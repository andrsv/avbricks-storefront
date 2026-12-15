const { createHash, randomBytes } = require("node:crypto")
const { createReadStream, createWriteStream } = require("node:fs")
const {
  lstat,
  mkdir,
  open,
  readFile,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} = require("node:fs/promises")
const { basename, isAbsolute, join, relative, resolve, sep } = require("node:path")
const { pipeline } = require("node:stream/promises")
const { gunzipSync } = require("node:zlib")
const yauzl = require("yauzl")
const {
  buildLDrawUrl,
  downloadHttps,
  parseCsvRows,
  replaceFiles,
  safeZipEntryName,
  sha256,
} = require("./catalog-acquisition.cjs")

const COLOR_MAPPINGS_URL =
  "https://cdn.rebrickable.com/media/downloads/color_mappings.csv.gz"
const REBRICKABLE_DOWNLOADS_URL = "https://rebrickable.com/downloads/"
const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const MAX_PNG_SIZE = 25 * 1024 * 1024
const IMAGE_CSV_HEADER = [
  "part_num",
  "rebrickable_color_id",
  "storage_key",
  "source_url",
  "license",
  "license_url",
  "attribution",
  "commercial_use",
]

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

function csvValue(value) {
  const text = String(value ?? "")
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function csvLine(values) {
  return `${values.map(csvValue).join(",")}\n`
}

function parseCsvObjects(csv, file) {
  const rows = parseCsvRows(csv.replace(/^\uFEFF/, "")).filter((row) =>
    row.some((value) => value.trim()),
  )
  if (!rows.length) {
    throw new Error(`${file} is empty`)
  }

  const headers = rows[0].map((header) => header.trim())
  if (headers.some((header) => !header) || new Set(headers).size !== headers.length) {
    throw new Error(`${file} has blank or duplicate column names`)
  }
  const objects = []
  for (const [index, values] of rows.slice(1).entries()) {
    if (values.length !== headers.length) {
      throw new Error(`${file} row ${index + 2} has the wrong number of columns`)
    }
    objects.push(Object.fromEntries(headers.map((header, column) => [
      header,
      values[column].trim(),
    ])))
  }
  return { headers, rows: objects }
}

function requireColumns(headers, file, required) {
  const missing = required.filter((column) => !headers.includes(column))
  if (missing.length) {
    throw new Error(`${file} is missing required columns: ${missing.join(", ")}`)
  }
}

function parseColors(csv) {
  const parsed = parseCsvObjects(csv, "colors.csv")
  requireColumns(parsed.headers, "colors.csv", ["id", "name"])
  const colors = new Map()
  for (const row of parsed.rows) {
    if (!/^\d+$/.test(row.id) || !Number.isSafeInteger(Number(row.id))) {
      continue
    }
    const colorId = Number(row.id)
    if (colors.has(colorId)) {
      throw new Error(`colors.csv contains duplicate color ID ${colorId}`)
    }
    colors.set(colorId, row.name)
  }
  return colors
}

function parsePartNumbers(csv) {
  const parsed = parseCsvObjects(csv, "parts.csv")
  requireColumns(parsed.headers, "parts.csv", ["part_num"])
  return new Set(parsed.rows.map((row) => row.part_num).filter(Boolean))
}

function parseColorMappings(csv) {
  const parsed = parseCsvObjects(csv, "color_mappings.csv")
  requireColumns(parsed.headers, "color_mappings.csv", [
    "id",
    "ext_system",
    "ext_id",
    "is_export_id",
  ])
  const exportsByColor = new Map()

  for (const row of parsed.rows) {
    if (
      row.ext_system !== "BL" ||
      !["true", "1"].includes(row.is_export_id.toLowerCase())
    ) {
      continue
    }
    if (!/^-?\d+$/.test(row.id) || !Number.isSafeInteger(Number(row.id))) {
      throw new Error(
        `color_mappings.csv contains an invalid BrickLink export mapping for color ${row.id}`,
      )
    }
    const colorId = Number(row.id)
    if (colorId < 0) {
      continue
    }
    if (!/^\d+$/.test(row.ext_id) || !Number.isSafeInteger(Number(row.ext_id))) {
      throw new Error(
        `color_mappings.csv contains an invalid BrickLink export mapping for color ${row.id}`,
      )
    }
    const bricklinkId = Number(row.ext_id)
    const values = exportsByColor.get(colorId) ?? new Set()
    values.add(bricklinkId)
    exportsByColor.set(colorId, values)
  }

  const mapped = new Map()
  const ambiguous = new Set()
  for (const [colorId, bricklinkIds] of exportsByColor) {
    if (bricklinkIds.size === 1) {
      mapped.set(colorId, [...bricklinkIds][0])
    } else {
      ambiguous.add(colorId)
    }
  }
  return { mapped, ambiguous }
}

function isEvidenceValue(value) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    !/\b(?:unknown|unverified|not verified|pending|todo|placeholder|n\/a|none|exact applicable license|exact required attribution)\b/i.test(
      value.trim(),
    )
  )
}

function requireHttpsUrl(value, field) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error(`${field} must be a valid HTTPS URL`)
  }
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error(`${field} must use HTTPS and contain no credentials`)
  }
  return url.href
}

async function readRightsEvidence(sourceDirectory) {
  const rightsPath = join(sourceDirectory, "image-rights.json")
  let content
  let rights
  try {
    content = await readFile(rightsPath, "utf8")
    rights = JSON.parse(content)
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error(
        "image-rights.json is required; verify current image-use rights and attribution before extraction",
      )
    }
    if (error instanceof SyntaxError) {
      throw new Error("image-rights.json must contain valid JSON")
    }
    throw error
  }

  if (
    !isRecord(rights) ||
    rights.verified !== true ||
    rights.commercial_use !== true
  ) {
    throw new Error(
      "image-rights.json must explicitly confirm verified commercial use",
    )
  }
  const verifiedAt =
    typeof rights.verified_at === "string" ? new Date(rights.verified_at) : null
  if (!verifiedAt || !Number.isFinite(verifiedAt.getTime())) {
    throw new Error("image-rights.json requires a valid verified_at timestamp")
  }
  if (!isEvidenceValue(rights.license) || !isEvidenceValue(rights.attribution)) {
    throw new Error(
      "image-rights.json requires the verified license text and exact attribution",
    )
  }

  return {
    verifiedAt: verifiedAt.toISOString(),
    license: rights.license.trim(),
    licenseUrl: requireHttpsUrl(rights.license_url, "license_url"),
    attribution: rights.attribution.trim(),
    sourceHash: sha256(Buffer.from(content)),
  }
}

async function writeAtomic(path, content) {
  const temporaryPath = `${path}.tmp-${process.pid}-${randomBytes(6).toString("hex")}`
  try {
    await writeFile(temporaryPath, content, { flag: "wx" })
    await rename(temporaryPath, path)
  } catch (error) {
    await rm(temporaryPath, { force: true })
    throw error
  }
}

async function ensureColorMappings(sourceDirectory, fetchImpl) {
  const path = join(sourceDirectory, "color_mappings.csv")
  try {
    const content = await readFile(path, "utf8")
    parseColorMappings(content)
    return { content, sourceUrl: null }
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw error
    }
  }

  const compressed = await downloadHttps(COLOR_MAPPINGS_URL, fetchImpl)
  let content
  try {
    content = gunzipSync(compressed).toString("utf8")
  } catch (error) {
    throw new Error(`Unable to decompress Rebrickable color mappings: ${error.message}`)
  }
  parseColorMappings(content)
  await writeAtomic(path, content)
  return { content, sourceUrl: COLOR_MAPPINGS_URL }
}

async function hashFile(path) {
  const hash = createHash("sha256")
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk)
  }
  return hash.digest("hex")
}

function parseDownloadManifest(content) {
  let manifest
  try {
    manifest = JSON.parse(content)
  } catch {
    throw new Error("download-manifest.json must contain valid JSON")
  }
  if (!isRecord(manifest) || manifest.version !== 1 || !isRecord(manifest.colors)) {
    throw new Error("download-manifest.json has an unsupported format")
  }
  return manifest
}

async function validateArchive(sourceDirectory, colorId, record) {
  if (
    !isRecord(record) ||
    record.status !== "succeeded" ||
    record.path !== `archives/ldraw/parts_${colorId}.zip` ||
    record.sourceUrl !== buildLDrawUrl(colorId) ||
    !Number.isSafeInteger(record.size) ||
    record.size <= 0 ||
    !/^[a-f0-9]{64}$/i.test(record.sha256)
  ) {
    throw new Error(`download-manifest.json has invalid metadata for color ${colorId}`)
  }

  const archivePath = join(sourceDirectory, record.path)
  const archiveInfo = await stat(archivePath)
  if (!archiveInfo.isFile() || archiveInfo.size !== record.size) {
    throw new Error(`LDraw archive for color ${colorId} does not match its recorded size`)
  }
  if ((await hashFile(archivePath)) !== record.sha256.toLowerCase()) {
    throw new Error(`LDraw archive for color ${colorId} does not match its recorded SHA-256`)
  }
  return archivePath
}

function isWithin(root, path) {
  const pathRelative = relative(root, path)
  return (
    pathRelative !== "" &&
    pathRelative !== ".." &&
    !pathRelative.startsWith(`..${sep}`) &&
    !isAbsolute(pathRelative)
  )
}

async function assertPngFile(path, expectedSize) {
  const info = await lstat(path)
  if (!info.isFile() || info.isSymbolicLink() || info.size !== expectedSize) {
    throw new Error(`Existing image is not a regular file of the expected size: ${path}`)
  }
  const file = await open(path, "r")
  try {
    const header = Buffer.alloc(PNG_SIGNATURE.length)
    const { bytesRead } = await file.read(header, 0, header.length, 0)
    if (bytesRead !== PNG_SIGNATURE.length || !header.equals(PNG_SIGNATURE)) {
      throw new Error(`Image is not a valid PNG file: ${path}`)
    }
  } finally {
    await file.close()
  }
}

async function ensureSafeImageDirectory(storageRoot, colorId) {
  const imageDirectory = join(storageRoot, "ldraw", String(colorId))
  await mkdir(imageDirectory, { recursive: true })
  const actualDirectory = await realpath(imageDirectory)
  if (!isWithin(storageRoot, actualDirectory)) {
    throw new Error(`Image directory resolves outside storage root: ${imageDirectory}`)
  }
  return actualDirectory
}

function extractArchive(archivePath, colorId, partNumbers, storageRoot, onImage) {
  return new Promise((resolvePromise, rejectPromise) => {
    yauzl.open(
      archivePath,
      {
        autoClose: false,
        lazyEntries: true,
        strictFileNames: true,
        validateEntrySizes: true,
      },
      (openError, zipFile) => {
        if (openError || !zipFile) {
          rejectPromise(openError || new Error(`Unable to open ${archivePath}`))
          return
        }

        const stats = { imagesExtracted: 0, imagesReused: 0, unmatchedPngEntries: 0 }
        const entryNames = new Set()
        const partNumbersSeen = new Set()
        let settled = false
        let temporaryPath

        const fail = async (error) => {
          if (settled) return
          settled = true
          zipFile.close()
          if (temporaryPath) {
            await rm(temporaryPath, { force: true })
          }
          rejectPromise(error)
        }

        const processEntry = async (entry) => {
          const entryName = safeZipEntryName(entry.fileName)
          if (entryNames.has(entryName)) {
            throw new Error(`Duplicate ZIP entry: ${entryName}`)
          }
          entryNames.add(entryName)
          const mode = (entry.externalFileAttributes >>> 16) & 0o170000
          if (mode === 0o120000) {
            throw new Error(`Symbolic links are not allowed in ZIPs: ${entryName}`)
          }
          if (entryName.endsWith("/")) return

          const imageFileName = entryName.split("/").pop()
          if (!/^[A-Za-z0-9._+-]+\.png$/i.test(imageFileName)) return
          const partNumber = imageFileName.replace(/\.png$/i, "")
          if (!partNumbers.has(partNumber)) {
            stats.unmatchedPngEntries += 1
            return
          }
          if (partNumbersSeen.has(partNumber)) {
            throw new Error(
              `Archive for color ${colorId} contains duplicate PNGs for part ${partNumber}`,
            )
          }
          partNumbersSeen.add(partNumber)
          if (entry.uncompressedSize <= PNG_SIGNATURE.length || entry.uncompressedSize > MAX_PNG_SIZE) {
            throw new Error(
              `PNG entry ${entryName} has an invalid or excessive size`,
            )
          }

          const imageDirectory = await ensureSafeImageDirectory(storageRoot, colorId)
          const storageKey = `ldraw/${colorId}/${imageFileName}`
          const imagePath = join(imageDirectory, basename(imageFileName))
          if (!isWithin(storageRoot, imagePath)) {
            throw new Error(`Image path resolves outside storage root: ${storageKey}`)
          }

          try {
            await assertPngFile(imagePath, entry.uncompressedSize)
            stats.imagesReused += 1
            await onImage({ partNumber, colorId, storageKey })
            return
          } catch (error) {
            if (error.code !== "ENOENT") {
              throw error
            }
          }

          temporaryPath = `${imagePath}.tmp-${process.pid}-${randomBytes(6).toString("hex")}`
          const stream = await new Promise((resolveStream, rejectStream) => {
            zipFile.openReadStream(entry, (streamError, readStream) => {
              if (streamError || !readStream) {
                rejectStream(
                  streamError || new Error(`Unable to read ZIP entry ${entryName}`),
                )
                return
              }
              resolveStream(readStream)
            })
          })
          try {
            await pipeline(
              stream,
              createWriteStream(temporaryPath, { flags: "wx" }),
            )
            await assertPngFile(temporaryPath, entry.uncompressedSize)
            await rename(temporaryPath, imagePath)
            temporaryPath = undefined
          } catch (error) {
            if (temporaryPath) {
              await rm(temporaryPath, { force: true })
              temporaryPath = undefined
            }
            throw error
          }
          stats.imagesExtracted += 1
          await onImage({ partNumber, colorId, storageKey })
        }

        zipFile.on("error", (error) => {
          void fail(error)
        })
        zipFile.on("entry", (entry) => {
          processEntry(entry)
            .then(() => {
              if (!settled) zipFile.readEntry()
            })
            .catch((error) => void fail(error))
        })
        zipFile.on("end", () => {
          if (settled) return
          settled = true
          zipFile.close()
          resolvePromise(stats)
        })
        zipFile.readEntry()
      },
    )
  })
}

function buildCrosswalk(colors, mappings) {
  const rows = [
    csvLine([
      "rebrickable_color_id",
      "bricklink_color_id",
      "rebrickable_color_name",
      "mapping_status",
    ]),
  ]
  for (const [colorId, colorName] of [...colors].sort((a, b) => a[0] - b[0])) {
    const status = mappings.ambiguous.has(colorId)
      ? "ambiguous"
      : mappings.mapped.has(colorId)
        ? "mapped"
        : "unmapped"
    rows.push(
      csvLine([
        colorId,
        mappings.mapped.get(colorId) ?? "",
        colorName,
        status,
      ]),
    )
  }
  return rows.join("")
}

async function extractLDrawImages({
  sourceDirectory,
  imageStorageDirectory,
  fetchImpl = fetch,
}) {
  const sourceRoot = resolve(sourceDirectory)
  const storageDirectory = resolve(imageStorageDirectory)
  const rights = await readRightsEvidence(sourceRoot)

  const [manifestContent, partsCsv, colorsCsv] = await Promise.all([
    readFile(join(sourceRoot, "download-manifest.json"), "utf8"),
    readFile(join(sourceRoot, "parts.csv"), "utf8"),
    readFile(join(sourceRoot, "colors.csv"), "utf8"),
  ])
  const manifest = parseDownloadManifest(manifestContent)
  const parts = parsePartNumbers(partsCsv)
  const colors = parseColors(colorsCsv)
  const mappingSource = await ensureColorMappings(sourceRoot, fetchImpl)
  const mappings = parseColorMappings(mappingSource.content)
  const successfulArchives = Object.entries(manifest.colors)
    .filter(([, record]) => isRecord(record) && record.status === "succeeded")
    .sort(([left], [right]) => Number(left) - Number(right))
  const failedColorIds = Object.entries(manifest.colors)
    .filter(([, record]) => isRecord(record) && record.status === "failed")
    .map(([colorId]) => colorId)
    .sort((left, right) => Number(left) - Number(right))

  if (!successfulArchives.length) {
    throw new Error("download-manifest.json contains no successful LDraw archives")
  }
  for (const [colorId] of successfulArchives) {
    if (!/^\d+$/.test(colorId) || !Number.isSafeInteger(Number(colorId))) {
      throw new Error(`download-manifest.json contains an invalid color ID: ${colorId}`)
    }
    if (!colors.has(Number(colorId))) {
      throw new Error(`colors.csv is missing Rebrickable color ${colorId}`)
    }
  }

  await mkdir(storageDirectory, { recursive: true })
  const storageRoot = await realpath(storageDirectory)
  const stagingDirectory = join(
    sourceRoot,
    `.ldraw-extract-stage-${process.pid}-${Date.now()}`,
  )
  await mkdir(stagingDirectory, { recursive: true })
  const imagesStagePath = join(stagingDirectory, "images.csv")
  const crosswalkStagePath = join(stagingDirectory, "bricklink-color-crosswalk.csv")
  const reportStagePath = join(stagingDirectory, "ldraw-extraction-report.json")
  const imageFile = await open(imagesStagePath, "wx")
  let imagesExtracted = 0
  let imagesReused = 0
  let unmatchedPngEntries = 0
  const unmappedColorIds = []
  const ambiguousColorIds = []

  try {
    await imageFile.writeFile(csvLine(IMAGE_CSV_HEADER))
    for (const [colorId, record] of successfulArchives) {
      const archivePath = await validateArchive(sourceRoot, colorId, record)
      const colorNumber = Number(colorId)
      const archiveStats = await extractArchive(
        archivePath,
        colorNumber,
        parts,
        storageRoot,
        async ({ partNumber, colorId: imageColorId, storageKey }) => {
          await imageFile.writeFile(
            csvLine([
              partNumber,
              imageColorId,
              storageKey,
              REBRICKABLE_DOWNLOADS_URL,
              rights.license,
              rights.licenseUrl,
              rights.attribution,
              "true",
            ]),
          )
        },
      )
      imagesExtracted += archiveStats.imagesExtracted
      imagesReused += archiveStats.imagesReused
      unmatchedPngEntries += archiveStats.unmatchedPngEntries
      if (mappings.ambiguous.has(colorNumber)) {
        ambiguousColorIds.push(colorId)
      } else if (!mappings.mapped.has(colorNumber)) {
        unmappedColorIds.push(colorId)
      }
    }
  } catch (error) {
    await imageFile.close()
    await rm(stagingDirectory, { recursive: true, force: true })
    throw error
  }
  await imageFile.close()

  const report = {
    source: "Rebrickable LDraw color archives",
    mappingSource: mappingSource.sourceUrl ?? "catalog-downloads/color_mappings.csv",
    rightsEvidence: {
      file: "image-rights.json",
      sha256: rights.sourceHash,
      verified_at: rights.verifiedAt,
    },
    archivesProcessed: successfulArchives.length,
    failedColorIds,
    imagesExtracted,
    imagesReused,
    unmatchedPngEntries,
    unmappedColorIds,
    ambiguousColorIds,
    imageStorageDirectory: storageRoot,
  }

  try {
    await writeFile(crosswalkStagePath, buildCrosswalk(colors, mappings))
    await writeFile(reportStagePath, `${JSON.stringify(report, null, 2)}\n`)
    await replaceFiles(
      [
        {
          stagedPath: imagesStagePath,
          targetPath: join(sourceRoot, "images.csv"),
        },
        {
          stagedPath: crosswalkStagePath,
          targetPath: join(sourceRoot, "bricklink-color-crosswalk.csv"),
        },
        {
          stagedPath: reportStagePath,
          targetPath: join(sourceRoot, "ldraw-extraction-report.json"),
        },
      ],
      stagingDirectory,
    )
  } finally {
    await rm(stagingDirectory, { recursive: true, force: true })
  }

  return report
}

function parseArguments(argumentsList) {
  const options = {}
  for (let index = 0; index < argumentsList.length; index += 1) {
    const argument = argumentsList[index]
    if (argument === "--help") {
      options.help = true
      continue
    }
    if (
      !["--source-dir", "--image-storage-dir"].includes(argument) ||
      !argumentsList[index + 1]
    ) {
      throw new Error(
        "Usage: npm run catalog:extract-images -- [--source-dir <path>] [--image-storage-dir <path>]",
      )
    }
    const key = argument === "--source-dir" ? "sourceDirectory" : "imageStorageDirectory"
    options[key] = argumentsList[index + 1]
    index += 1
  }
  return options
}

async function main() {
  const options = parseArguments(process.argv.slice(2))
  if (options.help) {
    console.log(
      "Extract Rebrickable LDraw PNGs after preparing a verified catalog-downloads/image-rights.json file.",
    )
    console.log(
      "Options: --source-dir <path> --image-storage-dir <path>",
    )
    return
  }

  const sourceDirectory =
    options.sourceDirectory ?? resolve(__dirname, "../../../catalog-downloads")
  const imageStorageDirectory =
    options.imageStorageDirectory ?? join(sourceDirectory, "images")
  const report = await extractLDrawImages({
    sourceDirectory,
    imageStorageDirectory,
  })
  console.log(JSON.stringify(report, null, 2))
  console.log(
    `Set CATALOG_IMAGE_STORAGE_DIR to "${report.imageStorageDirectory}" before running catalog:import.`,
  )
}

if (require.main === module) {
  main().catch((error) => {
    console.error(`LDraw image extraction failed: ${error.message}`)
    process.exitCode = 1
  })
}

module.exports = {
  COLOR_MAPPINGS_URL,
  extractLDrawImages,
  parseColorMappings,
}
