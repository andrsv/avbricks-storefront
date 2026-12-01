import { access, readFile } from "node:fs/promises"
import { resolve } from "node:path"
import type { ExecArgs } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import { CATALOG_MODULE } from "../modules/catalog"
import type {
  CatalogImportInput,
  CatalogImportReport,
} from "../modules/catalog/importer"

function optionValue(name: string) {
  const index = process.argv.indexOf(name)
  if (index < 0) {
    return undefined
  }

  const value = process.argv[index + 1]
  if (!value || value.startsWith("--")) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `${name} requires a value`,
    )
  }

  return value
}

async function readRequiredFile(path: string) {
  try {
    return await readFile(path, "utf8")
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Unable to read ${path}: ${message}`,
    )
  }
}

export default async function importCatalog({ container }: ExecArgs) {
  const sourceDirectoryArgument = optionValue("--source-dir")
  if (!sourceDirectoryArgument) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Usage: npm run catalog:import -- --source-dir <download-directory>",
    )
  }

  const sourceDirectory = resolve(sourceDirectoryArgument)
  const imageManifestPath = resolve(sourceDirectory, "images.csv")
  let imagesCsv: string | undefined
  try {
    await access(imageManifestPath)
    imagesCsv = await readRequiredFile(imageManifestPath)
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? error.code
        : undefined
    if (code !== "ENOENT") {
      throw error
    }
  }

  const imageStorageDirectory = process.env.CATALOG_IMAGE_STORAGE_DIR
  if (imagesCsv && !imageStorageDirectory) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Set CATALOG_IMAGE_STORAGE_DIR before importing images.csv",
    )
  }

  const source: CatalogImportInput = {
    categoriesCsv: await readRequiredFile(
      resolve(sourceDirectory, "part_categories.csv"),
    ),
    partsCsv: await readRequiredFile(resolve(sourceDirectory, "parts.csv")),
    colorsCsv: await readRequiredFile(resolve(sourceDirectory, "colors.csv")),
    manifestJson: await readRequiredFile(
      resolve(sourceDirectory, "catalog-manifest.json"),
    ),
    ...(imagesCsv ? { imagesCsv } : {}),
    ...(imageStorageDirectory
      ? { imageStorageDirectory: resolve(imageStorageDirectory) }
      : {}),
  }

  const catalogService = container.resolve(CATALOG_MODULE) as {
    importCatalog: (
      input: CatalogImportInput,
    ) => Promise<CatalogImportReport>
  }
  const report = await catalogService.importCatalog(source)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER) as {
    info: (message: string) => void
  }
  logger.info(JSON.stringify(report, null, 2))
}
