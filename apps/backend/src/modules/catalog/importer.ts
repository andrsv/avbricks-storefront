import { createHash } from "node:crypto"
import { realpath, stat } from "node:fs/promises"
import { extname, relative, resolve, sep } from "node:path"
import { MedusaError } from "@medusajs/framework/utils"

const REBRICKABLE_DOWNLOADS_URL = "https://rebrickable.com/downloads/"

type CatalogPartInput = {
  part_number: string
  name: string
  category_id: string
  category_name: string
  source_import_id: string
}

type CatalogColorInput = {
  rebrickable_id: number
  name: string
  rgb: string
  is_transparent: boolean
  source_import_id: string
}

type CatalogImageAssetInput = {
  part_number: string
  storage_key: string
  source_url: string
  license: string
  license_url: string
  attribution: string
  commercial_use: boolean
  source_import_id: string
}

type CatalogImportInput = {
  partsCsv: string
  colorsCsv: string
  categoriesCsv: string
  manifestJson: string
  imagesCsv?: string
  imageStorageDirectory?: string
}

type CatalogImportReport = {
  imported: number
  updated: number
  rejected: number
  unmatched: number
  rejectedRows: Array<{ file: string; row: number; reason: string }>
  unmatchedRows: Array<{ file: string; row: number; reason: string }>
  sourceVersion: string
}

type CatalogRepository = {
  listCatalogParts(filters: {
    part_numbers: string[]
  }): Promise<Array<CatalogPartInput & { id: string }>>
  createCatalogParts(rows: CatalogPartInput[]): Promise<unknown>
  updateCatalogParts(rows: Array<CatalogPartInput & { id: string }>): Promise<unknown>
  listCatalogColors(filters: {
    rebrickable_ids: number[]
  }): Promise<Array<CatalogColorInput & { id: string }>>
  createCatalogColors(rows: CatalogColorInput[]): Promise<unknown>
  updateCatalogColors(
    rows: Array<CatalogColorInput & { id: string }>,
  ): Promise<unknown>
  listCatalogImageAssets(filters: {
    storage_keys: string[]
  }): Promise<Array<CatalogImageAssetInput & { id: string }>>
  createCatalogImageAssets(rows: CatalogImageAssetInput[]): Promise<unknown>
  updateCatalogImageAssets(
    rows: Array<CatalogImageAssetInput & { id: string }>,
  ): Promise<unknown>
  createCatalogImports(
    input: {
      source_name: string
      source_url: string
      retrieved_at: Date
      source_version: string
      source_hash: string
      license: string
      attribution: string
      imported_count: number
      updated_count: number
      rejected_count: number
      unmatched_count: number
    },
  ): Promise<{ id: string }>
}

type CsvRecord = Record<string, string>
type CsvRow = { file: string; row: number; values: CsvRecord }
type ParsedCsv = { headers: string[]; rows: CsvRow[] }

function parseCsv(csv: string, file: string): ParsedCsv {
  const content = csv.replace(/^\uFEFF/, "")
  const rows: string[][] = []
  let row: string[] = []
  let field = ""
  let quoted = false

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index]

    if (quoted) {
      if (character === '"' && content[index + 1] === '"') {
        field += '"'
        index += 1
      } else if (character === '"') {
        quoted = false
      } else {
        field += character
      }
      continue
    }

    if (character === '"' && field.length === 0) {
      quoted = true
    } else if (character === ",") {
      row.push(field)
      field = ""
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && content[index + 1] === "\n") {
        index += 1
      }
      row.push(field)
      rows.push(row)
      row = []
      field = ""
    } else if (character === '"') {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `${file} contains a quote inside an unquoted field`,
      )
    } else {
      field += character
    }
  }

  if (quoted) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${file} contains an unterminated quoted field`,
    )
  }

  if (field.length || row.length) {
    row.push(field)
    rows.push(row)
  }

  const header = rows.shift()?.map((value) => value.trim())
  if (!header?.length || header.some((value) => !value)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${file} must start with a non-empty header row`,
    )
  }
  if (new Set(header).size !== header.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${file} contains duplicate column names`,
    )
  }

  return {
    headers: header,
    rows: rows
      .filter((values) => values.some((value) => value.trim().length > 0))
      .map((values, index) => {
        if (values.length !== header.length) {
          throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            `${file} row ${index + 2} has the wrong number of columns`,
          )
        }

        return {
          file,
          row: index + 2,
          values: Object.fromEntries(
            header.map((key, column) => [key, values[column].trim()]),
          ),
        }
      }),
  }
}

function requireColumns(headers: string[], file: string, columns: string[]) {
  const missing = columns.filter((column) => !headers.includes(column))
  if (missing.length) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${file} is missing required columns: ${missing.join(", ")}`,
    )
  }
}

async function validateImageStorageKey(
  storageDirectory: string,
  storageKey: string,
) {
  const segments = storageKey.split("/")
  if (
    !storageKey ||
    storageKey.includes("\\") ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "storage_key must be a normalized relative path",
    )
  }

  const extension = extname(storageKey).toLowerCase()
  if (![".png", ".jpg", ".jpeg", ".webp"].includes(extension)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "storage_key must reference a supported image format",
    )
  }

  const root = await realpath(storageDirectory)
  const assetPath = await realpath(resolve(root, ...segments))
  const assetRelativePath = relative(root, assetPath)
  if (
    !assetRelativePath ||
    assetRelativePath.startsWith(`..${sep}`) ||
    assetRelativePath === ".." ||
    resolve(root, assetRelativePath) !== assetPath
  ) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "storage_key resolves outside the image storage directory",
    )
  }

  if (!(await stat(assetPath)).isFile()) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "storage_key must reference a file",
    )
  }
}

function requiredValue(row: CsvRow, key: string) {
  return row.values[key]?.trim() ?? ""
}

function isHttpsUrl(value: string) {
  try {
    return new URL(value).protocol === "https:"
  } catch {
    return false
  }
}

function parseBoolean(value: string) {
  const normalized = value.trim().toLowerCase()
  if (["1", "t", "true", "yes"].includes(normalized)) {
    return true
  }
  if (["0", "f", "false", "no"].includes(normalized)) {
    return false
  }
  return null
}

function parseManifest(manifestJson: string) {
  let manifest: {
    retrievedAt?: unknown
    sourceVersion?: unknown
    license?: unknown
    attribution?: unknown
  }

  try {
    manifest = JSON.parse(manifestJson)
  } catch {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "catalog-manifest.json must contain valid JSON",
    )
  }

  const retrievedAt =
    typeof manifest.retrievedAt === "string" ? new Date(manifest.retrievedAt) : null
  if (!retrievedAt || !Number.isFinite(retrievedAt.getTime())) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "catalog-manifest.json requires a valid retrievedAt date",
    )
  }

  const license = typeof manifest.license === "string" ? manifest.license.trim() : ""
  const attribution =
    typeof manifest.attribution === "string" ? manifest.attribution.trim() : ""
  if (!license || !attribution) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "catalog-manifest.json requires license and attribution",
    )
  }

  const sourceVersion =
    typeof manifest.sourceVersion === "string" ? manifest.sourceVersion.trim() : ""

  return { retrievedAt, sourceVersion, license, attribution }
}

export async function importCatalogSource(
  repository: CatalogRepository,
  source: CatalogImportInput,
): Promise<CatalogImportReport> {
  const rejectedRows: CatalogImportReport["rejectedRows"] = []
  const unmatchedRows: CatalogImportReport["unmatchedRows"] = []
  const categories = new Map<string, string>()
  const seenCategories = new Set<string>()
  const categoryCsv = parseCsv(source.categoriesCsv, "part_categories.csv")
  requireColumns(categoryCsv.headers, "part_categories.csv", ["id", "name"])

  for (const row of categoryCsv.rows) {
    const id = requiredValue(row, "id")
    const name = requiredValue(row, "name")
    if (!id || !name || !/^\d+$/.test(id)) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "category id and name are required",
      })
    } else if (seenCategories.has(id)) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: `duplicate category id ${id}`,
      })
    } else {
      seenCategories.add(id)
      categories.set(id, name)
    }
  }

  const parts: CatalogPartInput[] = []
  const seenParts = new Set<string>()
  const partsCsv = parseCsv(source.partsCsv, "parts.csv")
  requireColumns(partsCsv.headers, "parts.csv", [
    "part_num",
    "name",
    "part_cat_id",
  ])
  for (const row of partsCsv.rows) {
    const partNumber = requiredValue(row, "part_num")
    const name = requiredValue(row, "name")
    const categoryId = requiredValue(row, "part_cat_id")

    if (!partNumber) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "part_num is required",
      })
    } else if (!name || !categoryId) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "name and part_cat_id are required",
      })
    } else if (seenParts.has(partNumber)) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: `duplicate part_num ${partNumber}`,
      })
    } else if (!categories.has(categoryId)) {
      unmatchedRows.push({
        file: row.file,
        row: row.row,
        reason: `part_cat_id ${categoryId} is not present in part_categories.csv`,
      })
      seenParts.add(partNumber)
    } else {
      seenParts.add(partNumber)
      parts.push({
        part_number: partNumber,
        name,
        category_id: categoryId,
        category_name: categories.get(categoryId)!,
        source_import_id: "",
      })
    }
  }

  const colors: CatalogColorInput[] = []
  const seenColors = new Set<number>()
  const colorsCsv = parseCsv(source.colorsCsv, "colors.csv")
  requireColumns(colorsCsv.headers, "colors.csv", [
    "id",
    "name",
    "rgb",
    "is_trans",
  ])
  for (const row of colorsCsv.rows) {
    const rawId = requiredValue(row, "id")
    const id = Number(rawId)
    const name = requiredValue(row, "name")
    const rgb = requiredValue(row, "rgb").toUpperCase()
    const transparent = parseBoolean(requiredValue(row, "is_trans"))

    if (!rawId || !Number.isSafeInteger(id) || id < 0 || !name) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "a valid non-negative id and name are required",
      })
    } else if (seenColors.has(id)) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: `duplicate color id ${id}`,
      })
    } else if (!/^[A-F0-9]{6}$/.test(rgb)) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "rgb must be six hexadecimal characters",
      })
    } else if (transparent === null) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "is_trans must be a boolean value",
      })
    } else {
      seenColors.add(id)
      colors.push({
        rebrickable_id: id,
        name,
        rgb,
        is_transparent: transparent,
        source_import_id: "",
      })
    }
  }

  const imagesCsv = source.imagesCsv
    ? parseCsv(source.imagesCsv, "images.csv")
    : { headers: [], rows: [] }
  if (source.imagesCsv) {
    requireColumns(imagesCsv.headers, "images.csv", [
      "part_num",
      "storage_key",
      "source_url",
      "license",
      "license_url",
      "attribution",
      "commercial_use",
    ])
  }
  const imageAssets: CatalogImageAssetInput[] = []
  const seenStorageKeys = new Set<string>()
  const partNumbers = new Set(parts.map((part) => part.part_number))

  for (const row of imagesCsv.rows) {
    const partNumber = requiredValue(row, "part_num")
    const storageKey = requiredValue(row, "storage_key")
    const sourceUrl = requiredValue(row, "source_url")
    const license = requiredValue(row, "license")
    const licenseUrl = requiredValue(row, "license_url")
    const attribution = requiredValue(row, "attribution")
    const commercialUse = parseBoolean(requiredValue(row, "commercial_use"))

    if (commercialUse !== true) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "commercial-use rights must be explicitly confirmed",
      })
    } else if (
      !partNumber ||
      !storageKey ||
      !license ||
      !attribution ||
      !isHttpsUrl(licenseUrl)
    ) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "part, storage key, license, HTTPS license URL, and attribution are required",
      })
    } else if (sourceUrl !== REBRICKABLE_DOWNLOADS_URL) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "image source must be the published Rebrickable bulk downloads page",
      })
    } else if (seenStorageKeys.has(storageKey)) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: `duplicate storage_key ${storageKey}`,
      })
    } else if (!partNumbers.has(partNumber)) {
      unmatchedRows.push({
        file: row.file,
        row: row.row,
        reason: `part_num ${partNumber} is not present in parts.csv`,
      })
    } else if (!source.imageStorageDirectory) {
      rejectedRows.push({
        file: row.file,
        row: row.row,
        reason: "CATALOG_IMAGE_STORAGE_DIR is required for image imports",
      })
    } else {
      try {
        await validateImageStorageKey(source.imageStorageDirectory, storageKey)
      } catch (error) {
        rejectedRows.push({
          file: row.file,
          row: row.row,
          reason: error instanceof Error ? error.message : String(error),
        })
        continue
      }

      seenStorageKeys.add(storageKey)
      imageAssets.push({
        part_number: partNumber,
        storage_key: storageKey,
        source_url: sourceUrl,
        license,
        license_url: licenseUrl,
        attribution,
        commercial_use: true,
        source_import_id: "",
      })
    }
  }

  const manifest = parseManifest(source.manifestJson)
  const sourceHash = createHash("sha256")
    .update(
      [
        ["part_categories.csv", source.categoriesCsv],
        ["parts.csv", source.partsCsv],
        ["colors.csv", source.colorsCsv],
        ["images.csv", source.imagesCsv ?? ""],
      ]
        .map(([name, content]) => `${name}\0${content}\0`)
        .join(""),
    )
    .digest("hex")
  const sourceVersion = manifest.sourceVersion || `sha256:${sourceHash}`

  const existingParts = parts.length
    ? await repository.listCatalogParts({
        part_numbers: parts.map((part) => part.part_number),
      })
    : []
  const existingColors = colors.length
    ? await repository.listCatalogColors({
        rebrickable_ids: colors.map((color) => color.rebrickable_id),
      })
    : []
  const existingImages = imageAssets.length
    ? await repository.listCatalogImageAssets({
        storage_keys: imageAssets.map((asset) => asset.storage_key),
      })
    : []

  const existingPartsByNumber = new Map(
    existingParts.map((part) => [part.part_number, part]),
  )
  const existingColorsById = new Map(
    existingColors.map((color) => [color.rebrickable_id, color]),
  )
  const existingImagesByKey = new Map(
    existingImages.map((asset) => [asset.storage_key, asset]),
  )

  const imported =
    parts.filter((part) => !existingPartsByNumber.has(part.part_number)).length +
    colors.filter((color) => !existingColorsById.has(color.rebrickable_id)).length +
    imageAssets.filter((asset) => !existingImagesByKey.has(asset.storage_key))
      .length
  const updated =
    parts.length - parts.filter((part) => !existingPartsByNumber.has(part.part_number))
      .length +
    colors.length -
      colors.filter((color) => !existingColorsById.has(color.rebrickable_id))
        .length +
    imageAssets.length -
      imageAssets.filter((asset) => !existingImagesByKey.has(asset.storage_key))
        .length

  const importRecord = await repository.createCatalogImports({
    source_name: "Rebrickable",
    source_url: REBRICKABLE_DOWNLOADS_URL,
    retrieved_at: manifest.retrievedAt,
    source_version: sourceVersion,
    source_hash: sourceHash,
    license: manifest.license,
    attribution: manifest.attribution,
    imported_count: imported,
    updated_count: updated,
    rejected_count: rejectedRows.length,
    unmatched_count: unmatchedRows.length,
  })

  const partsToCreate: CatalogPartInput[] = []
  const partsToUpdate: Array<CatalogPartInput & { id: string }> = []
  for (const part of parts) {
    const value = { ...part, source_import_id: importRecord.id }
    const existing = existingPartsByNumber.get(part.part_number)
    if (existing) {
      partsToUpdate.push({ ...value, id: existing.id })
    } else {
      partsToCreate.push(value)
    }
  }

  const colorsToCreate: CatalogColorInput[] = []
  const colorsToUpdate: Array<CatalogColorInput & { id: string }> = []
  for (const color of colors) {
    const value = { ...color, source_import_id: importRecord.id }
    const existing = existingColorsById.get(color.rebrickable_id)
    if (existing) {
      colorsToUpdate.push({ ...value, id: existing.id })
    } else {
      colorsToCreate.push(value)
    }
  }

  const imagesToCreate: CatalogImageAssetInput[] = []
  const imagesToUpdate: Array<CatalogImageAssetInput & { id: string }> = []
  for (const asset of imageAssets) {
    const value = { ...asset, source_import_id: importRecord.id }
    const existing = existingImagesByKey.get(asset.storage_key)
    if (existing) {
      imagesToUpdate.push({ ...value, id: existing.id })
    } else {
      imagesToCreate.push(value)
    }
  }

  if (partsToCreate.length) {
    await repository.createCatalogParts(partsToCreate)
  }
  if (partsToUpdate.length) {
    await repository.updateCatalogParts(partsToUpdate)
  }
  if (colorsToCreate.length) {
    await repository.createCatalogColors(colorsToCreate)
  }
  if (colorsToUpdate.length) {
    await repository.updateCatalogColors(colorsToUpdate)
  }
  if (imagesToCreate.length) {
    await repository.createCatalogImageAssets(imagesToCreate)
  }
  if (imagesToUpdate.length) {
    await repository.updateCatalogImageAssets(imagesToUpdate)
  }

  return {
    imported,
    updated,
    rejected: rejectedRows.length,
    unmatched: unmatchedRows.length,
    rejectedRows,
    unmatchedRows,
    sourceVersion,
  }
}

export type {
  CatalogImportInput,
  CatalogImportReport,
  CatalogRepository,
}
