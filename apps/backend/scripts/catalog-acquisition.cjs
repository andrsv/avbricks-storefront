const { createHash } = require("node:crypto")
const {
  mkdir,
  readFile,
  rename,
  rm,
  writeFile,
} = require("node:fs/promises")
const { join, resolve } = require("node:path")
const yauzl = require("yauzl")

const DEFAULT_METADATA_URL =
  "https://cdn.rebrickable.com/media/downloads/all_downloads.zip"
const REQUIRED_CSVS = ["parts.csv", "colors.csv", "part_categories.csv"]
const LDraw_URL = "https://cdn.rebrickable.com/media/downloads/ldraw"

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex")
}

function requireHttpsUrl(value) {
  let url
  try {
    url = new URL(value)
  } catch {
    throw new Error("Source URL must be a valid HTTPS URL")
  }

  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Source URL must use HTTPS and contain no credentials")
  }

  return url.href
}

function buildLDrawUrl(colorId) {
  if (!/^\d+$/.test(String(colorId)) || !Number.isSafeInteger(Number(colorId))) {
    throw new Error(`Color ID must be a safe integer: ${colorId}`)
  }

  return `${LDraw_URL}/parts_${Number(colorId)}.zip`
}

function safeZipEntryName(name) {
  if (
    !name ||
    name.includes("\0") ||
    name.includes("\\") ||
    name.startsWith("/") ||
    /^[a-zA-Z]:/.test(name) ||
    name.split("/").some((part) => part === ".." || part === ".")
  ) {
    throw new Error(`Unsafe ZIP entry path: ${JSON.stringify(name)}`)
  }

  return name
}

function readZip(buffer, collectNames = new Set()) {
  return new Promise((resolvePromise, rejectPromise) => {
    yauzl.fromBuffer(
      buffer,
      {
        lazyEntries: true,
        strictFileNames: true,
        validateEntrySizes: true,
      },
      (openError, zipFile) => {
        if (openError || !zipFile) {
          rejectPromise(openError || new Error("Unable to open ZIP archive"))
          return
        }

        const entries = new Map()
        const collected = new Map()
        let settled = false
        const fail = (error) => {
          if (settled) {
            return
          }
          settled = true
          zipFile.close()
          rejectPromise(error)
        }

        zipFile.on("error", fail)
        zipFile.on("entry", (entry) => {
          let entryName
          try {
            entryName = safeZipEntryName(entry.fileName)
            const mode = (entry.externalFileAttributes >>> 16) & 0o170000
            if (mode === 0o120000) {
              throw new Error(`Symbolic links are not allowed in ZIPs: ${entryName}`)
            }
            if (entries.has(entryName)) {
              throw new Error(`Duplicate ZIP entry: ${entryName}`)
            }
            entries.set(entryName, entry)
          } catch (error) {
            fail(error)
            return
          }

          if (entry.fileName.endsWith("/")) {
            zipFile.readEntry()
            return
          }

          zipFile.openReadStream(entry, (streamError, stream) => {
            if (streamError || !stream) {
              fail(streamError || new Error(`Unable to read ZIP entry ${entryName}`))
              return
            }

            const chunks = []
            if (collectNames.has(entryName)) {
              stream.on("data", (chunk) => chunks.push(chunk))
            }
            stream.on("error", fail)
            stream.on("end", () => {
              if (settled) {
                return
              }
              if (collectNames.has(entryName)) {
                collected.set(entryName, Buffer.concat(chunks))
              }
              zipFile.readEntry()
            })
            if (!collectNames.has(entryName)) {
              stream.resume()
            }
          })
        })
        zipFile.on("end", () => {
          if (settled) {
            return
          }
          settled = true
          resolvePromise({ entries, collected })
        })
        zipFile.readEntry()
      },
    )
  })
}

async function validateColorArchive(buffer) {
  const { entries } = await readZip(buffer)
  if (![...entries.keys()].some((entry) => !entry.endsWith("/"))) {
    throw new Error("LDraw archive contains no files")
  }
}

async function downloadHttps(url, fetchImpl = fetch) {
  let requestUrl = requireHttpsUrl(url)

  for (let redirects = 0; redirects <= 5; redirects += 1) {
    const response = await fetchImpl(requestUrl, { redirect: "manual" })
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location")
      if (!location || redirects === 5) {
        throw new Error("Download returned an invalid or excessive redirect")
      }
      requestUrl = requireHttpsUrl(new URL(location, requestUrl).href)
      continue
    }

    if (!response.ok) {
      throw new Error(`Download failed with HTTP ${response.status}`)
    }
    if (response.url) {
      requireHttpsUrl(response.url)
    }
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.length === 0) {
      throw new Error("Download returned an empty archive")
    }
    return buffer
  }

  throw new Error("Download exceeded the redirect limit")
}

function parseCsvRows(csv) {
  const rows = []
  let row = []
  let field = ""
  let quoted = false

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index]
    if (quoted) {
      if (character === '"' && csv[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        field += character
      }
    } else if (character === '"' && field.length === 0) {
      quoted = true
    } else if (character === ",") {
      row.push(field)
      field = ""
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && csv[index + 1] === "\n") {
        index += 1
      }
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else {
      field += character
    }
  }

  if (quoted) {
    throw new Error("colors.csv contains an unterminated quoted field")
  }
  if (row.length || field.length) {
    row.push(field)
    rows.push(row)
  }
  return rows
}

function readColorIds(colorsCsv) {
  const rows = parseCsvRows(colorsCsv.replace(/^\uFEFF/, ""))
  if (!rows.length) {
    throw new Error("colors.csv is empty")
  }
  const headers = rows[0].map((header) => header.trim())
  const idIndex = headers.indexOf("id")
  if (idIndex < 0) {
    throw new Error("colors.csv is missing its id column")
  }

  const ids = new Set()
  for (const [rowIndex, row] of rows.slice(1).entries()) {
    const value = (row[idIndex] || "").trim()
    if (!value) {
      continue
    }
    if (!/^-?\d+$/.test(value)) {
      throw new Error(
        `colors.csv row ${rowIndex + 2} has a non-numeric color ID: ${JSON.stringify(value)}`,
      )
    }
    const colorId = Number(value)
    if (!Number.isSafeInteger(colorId)) {
      throw new Error(
        `colors.csv row ${rowIndex + 2} has an unsafe color ID: ${JSON.stringify(value)}`,
      )
    }
    if (colorId < 0) {
      continue
    }
    ids.add(String(colorId))
  }
  return [...ids]
}

async function replaceFiles(files, stagingDirectory, fileOperations = {}) {
  const makeDirectory = fileOperations.mkdir || mkdir
  const renameFile = fileOperations.rename || rename
  const removeFile = fileOperations.rm || rm
  const backupDirectory = join(stagingDirectory, "backups")
  const completed = []
  await makeDirectory(backupDirectory, { recursive: true })

  try {
    for (const { stagedPath, targetPath } of files) {
      await makeDirectory(resolve(targetPath, ".."), { recursive: true })
      const backupPath = join(backupDirectory, `${completed.length}.bak`)
      let hadOriginal = false
      try {
        await renameFile(targetPath, backupPath)
        hadOriginal = true
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error
        }
      }
      completed.push({ targetPath, backupPath, hadOriginal })
      await renameFile(stagedPath, targetPath)
    }
  } catch (originalError) {
    const rollbackErrors = []
    for (const item of completed.reverse()) {
      try {
        await removeFile(item.targetPath, { force: true })
      } catch (error) {
        rollbackErrors.push(
          new Error(
            `Unable to remove partially replaced file ${item.targetPath}: ${error.message}`,
            { cause: error },
          ),
        )
      }
      if (item.hadOriginal) {
        try {
          await renameFile(item.backupPath, item.targetPath)
        } catch (error) {
          rollbackErrors.push(
            new Error(
              `Unable to restore backup for ${item.targetPath}: ${error.message}`,
              { cause: error },
            ),
          )
        }
      }
    }
    if (rollbackErrors.length) {
      throw new AggregateError(
        [originalError, ...rollbackErrors],
        `File replacement failed and rollback also failed: ${rollbackErrors
          .map((error) => error.message)
          .join("; ")}`,
        { cause: originalError },
      )
    }
    throw originalError
  }
}

async function writeManifest(outputDirectory, manifest) {
  const stagedPath = join(outputDirectory, `.manifest-${process.pid}.tmp`)
  await writeFile(stagedPath, `${JSON.stringify(manifest, null, 2)}\n`)
  await rename(stagedPath, join(outputDirectory, "download-manifest.json"))
}

async function readManifest(outputDirectory) {
  try {
    const content = await readFile(join(outputDirectory, "download-manifest.json"), "utf8")
    const parsed = JSON.parse(content)
    if (parsed.version !== 1 || typeof parsed !== "object") {
      throw new Error("Unsupported download manifest format")
    }
    parsed.colors = parsed.colors || {}
    return parsed
  } catch (error) {
    if (error.code === "ENOENT") {
      return { version: 1, colors: {} }
    }
    throw new Error(`Unable to read download-manifest.json: ${error.message}`)
  }
}

async function fileMatches(path, expectedHash) {
  try {
    const content = await readFile(path)
    return Boolean(expectedHash) && sha256(content) === expectedHash
  } catch {
    return false
  }
}

async function existingMetadataIsValid(outputDirectory, manifest, metadataUrl) {
  if (
    manifest.metadata?.status !== "succeeded" ||
    manifest.metadata.sourceUrl !== metadataUrl
  ) {
    return false
  }
  const archivePath = join(outputDirectory, manifest.metadata.archive.path)
  if (!(await fileMatches(archivePath, manifest.metadata.archive.sha256))) {
    return false
  }
  try {
    const archive = await readFile(archivePath)
    const { collected } = await readZip(archive, new Set(REQUIRED_CSVS))
    for (const name of REQUIRED_CSVS) {
      const file = manifest.metadata.files?.[name]
      if (!collected.has(name) || !file || sha256(collected.get(name)) !== file.sha256) {
        return false
      }
      if (!(await fileMatches(join(outputDirectory, name), file.sha256))) {
        return false
      }
    }
    return true
  } catch {
    return false
  }
}

async function acquireMetadata({ outputDirectory, metadataUrl, fetchImpl, now, manifest }) {
  if (await existingMetadataIsValid(outputDirectory, manifest, metadataUrl)) {
    return { reused: true }
  }

  const retrievedAt = now().toISOString()
  try {
    const archive = await downloadHttps(metadataUrl, fetchImpl)
    const { entries, collected } = await readZip(archive, new Set(REQUIRED_CSVS))
    for (const name of REQUIRED_CSVS) {
      if (!entries.has(name) || !collected.has(name)) {
        throw new Error(`Metadata ZIP is missing required ${name}`)
      }
    }

    const stagingDirectory = join(
      outputDirectory,
      `.metadata-stage-${process.pid}-${Date.now()}`,
    )
    await mkdir(stagingDirectory, { recursive: true })
    const archiveRelativePath = "archives/metadata/all_downloads.zip"
    const archiveStagedPath = join(stagingDirectory, "all_downloads.zip")
    await writeFile(archiveStagedPath, archive)
    const files = [
      {
        stagedPath: archiveStagedPath,
        targetPath: join(outputDirectory, archiveRelativePath),
      },
    ]
    const extractedFiles = {}
    for (const name of REQUIRED_CSVS) {
      const content = collected.get(name)
      const stagedPath = join(stagingDirectory, name)
      await writeFile(stagedPath, content)
      files.push({ stagedPath, targetPath: join(outputDirectory, name) })
      extractedFiles[name] = {
        path: name,
        size: content.length,
        sha256: sha256(content),
      }
    }
    await replaceFiles(files, stagingDirectory)
    await rm(stagingDirectory, { recursive: true, force: true })

    manifest.metadata = {
      status: "succeeded",
      sourceUrl: metadataUrl,
      retrievedAt,
      archive: {
        path: archiveRelativePath,
        size: archive.length,
        sha256: sha256(archive),
      },
      files: extractedFiles,
    }
    await writeManifest(outputDirectory, manifest)
    return { reused: false }
  } catch (error) {
    const previous = manifest.metadata
    manifest.metadata = {
      status: "failed",
      sourceUrl: metadataUrl,
      retrievedAt,
      error: error.message,
      ...(previous?.status === "succeeded" ? { previous } : {}),
    }
    await writeManifest(outputDirectory, manifest)
    throw new Error(`Metadata acquisition failed: ${error.message}`, {
      cause: error,
    })
  }
}

async function acquireColor({ outputDirectory, colorId, fetchImpl, now, manifest }) {
  const url = buildLDrawUrl(colorId)
  const relativePath = `archives/ldraw/parts_${colorId}.zip`
  const targetPath = join(outputDirectory, relativePath)
  const prior = manifest.colors[colorId]

  if (
    prior?.status === "succeeded" &&
    prior.sourceUrl === url &&
    (await fileMatches(targetPath, prior.sha256))
  ) {
    try {
      await validateColorArchive(await readFile(targetPath))
      return { colorId, status: "succeeded", reused: true, sha256: prior.sha256 }
    } catch {
      // Invalid cached archives are retried below; the original remains in place on failure.
    }
  }

  const retrievedAt = now().toISOString()
  try {
    const archive = await downloadHttps(url, fetchImpl)
    await validateColorArchive(archive)
    const stagingDirectory = join(
      outputDirectory,
      `.color-stage-${colorId}-${process.pid}-${Date.now()}`,
    )
    await mkdir(stagingDirectory, { recursive: true })
    const stagedPath = join(stagingDirectory, `parts_${colorId}.zip`)
    await writeFile(stagedPath, archive)
    await replaceFiles([{ stagedPath, targetPath }], stagingDirectory)
    await rm(stagingDirectory, { recursive: true, force: true })

    const result = {
      status: "succeeded",
      sourceUrl: url,
      retrievedAt,
      path: relativePath,
      size: archive.length,
      sha256: sha256(archive),
    }
    manifest.colors[colorId] = result
    await writeManifest(outputDirectory, manifest)
    return { colorId, status: result.status, reused: false, sha256: result.sha256 }
  } catch (error) {
    const failure = {
      status: "failed",
      sourceUrl: url,
      retrievedAt,
      error: error.message,
    }
    if (prior?.status === "succeeded") {
      failure.previousValidArchivePreserved = true
      failure.previous = prior
    }
    manifest.colors[colorId] = failure
    await writeManifest(outputDirectory, manifest)
    return { colorId, status: "failed", error: error.message }
  }
}

async function acquireCatalog({
  outputDirectory,
  metadataUrl = DEFAULT_METADATA_URL,
  fetchImpl = fetch,
  now = () => new Date(),
}) {
  const normalizedMetadataUrl = requireHttpsUrl(metadataUrl)
  const destination = resolve(outputDirectory)
  await mkdir(destination, { recursive: true })
  const manifest = await readManifest(destination)
  const metadata = await acquireMetadata({
    outputDirectory: destination,
    metadataUrl: normalizedMetadataUrl,
    fetchImpl,
    now,
    manifest,
  })
  const colorIds = readColorIds(
    await readFile(join(destination, "colors.csv"), "utf8"),
  )
  const colors = []
  for (const colorId of colorIds) {
    colors.push(
      await acquireColor({
        outputDirectory: destination,
        colorId,
        fetchImpl,
        now,
        manifest,
      }),
    )
  }

  return {
    metadata: {
      status: manifest.metadata.status,
      reused: metadata.reused,
      archive: manifest.metadata.archive,
    },
    colors,
    outputDirectory: destination,
  }
}

module.exports = {
  DEFAULT_METADATA_URL,
  REQUIRED_CSVS,
  acquireCatalog,
  buildLDrawUrl,
  downloadHttps,
  readColorIds,
  replaceFiles,
  requireHttpsUrl,
  safeZipEntryName,
  parseCsvRows,
  sha256,
  validateColorArchive,
}
