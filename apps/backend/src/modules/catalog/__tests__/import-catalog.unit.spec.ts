import { existsSync } from "node:fs"
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises"
import { join, resolve } from "node:path"
import { tmpdir } from "node:os"
import { expect, test } from "@jest/globals"

type CatalogPart = {
  id: string
  part_number: string
  name: string
  category_id: string
  category_name: string
  source_import_id: string
}

type CatalogColor = {
  id: string
  rebrickable_id: number
  name: string
  rgb: string
  is_transparent: boolean
  source_import_id: string
}

type CatalogImport = {
  id: string
  source_url: string
  retrieved_at: string
  source_version: string
  source_hash: string
  license: string
  attribution: string
}

type CatalogImageAsset = {
  id: string
  part_number: string
  storage_key: string
  source_url: string
  license: string
  license_url: string
  attribution: string
  commercial_use: boolean
  source_import_id: string
}

type CatalogRepository = {
  listCatalogParts: (filters: {
    part_numbers: string[]
  }) => Promise<CatalogPart[]>
  createCatalogParts: (rows: Omit<CatalogPart, "id">[]) => Promise<void>
  updateCatalogParts: (rows: CatalogPart[]) => Promise<void>
  listCatalogColors: (filters: {
    rebrickable_ids: number[]
  }) => Promise<CatalogColor[]>
  createCatalogColors: (rows: Omit<CatalogColor, "id">[]) => Promise<void>
  updateCatalogColors: (rows: CatalogColor[]) => Promise<void>
  listCatalogImageAssets: (filters: {
    storage_keys: string[]
  }) => Promise<CatalogImageAsset[]>
  createCatalogImports: (
    row: Omit<CatalogImport, "id"> & {
      imported_count: number
      updated_count: number
      rejected_count: number
      unmatched_count: number
    },
  ) => Promise<CatalogImport>
  createCatalogImageAssets: (
    rows: Omit<CatalogImageAsset, "id">[],
  ) => Promise<void>
  updateCatalogImageAssets: (rows: CatalogImageAsset[]) => Promise<void>
}

type CatalogSource = {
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

let importCatalogSource:
  | ((
      repository: CatalogRepository,
      source: CatalogSource,
    ) => Promise<CatalogImportReport>)
  | undefined

if (existsSync(resolve(__dirname, "../importer.ts"))) {
  importCatalogSource = require("../importer").importCatalogSource
}

function createRepository() {
  const parts: CatalogPart[] = []
  const colors: CatalogColor[] = []
  const imports: Array<
    CatalogImport & {
      imported_count: number
      updated_count: number
      rejected_count: number
      unmatched_count: number
    }
  > = []
  const images: CatalogImageAsset[] = []
  let nextId = 0

  const repository: CatalogRepository = {
    listCatalogParts: async ({ part_numbers }) =>
      parts.filter((part) => part_numbers.includes(part.part_number)),
    createCatalogParts: async (rows) => {
      parts.push(
        ...rows.map((row) => ({ ...row, id: `part_${++nextId}` })),
      )
    },
    updateCatalogParts: async (rows) => {
      rows.forEach((row) => {
        const index = parts.findIndex((part) => part.id === row.id)
        parts[index] = row
      })
    },
    listCatalogColors: async ({ rebrickable_ids }) =>
      colors.filter((color) => rebrickable_ids.includes(color.rebrickable_id)),
    createCatalogColors: async (rows) => {
      colors.push(
        ...rows.map((row) => ({ ...row, id: `color_${++nextId}` })),
      )
    },
    updateCatalogColors: async (rows) => {
      rows.forEach((row) => {
        const index = colors.findIndex((color) => color.id === row.id)
        colors[index] = row
      })
    },
    listCatalogImageAssets: async ({ storage_keys }) =>
      images.filter((asset) => storage_keys.includes(asset.storage_key)),
    createCatalogImports: async (row) => {
      const record = { ...row, id: `import_${++nextId}` }
      imports.push(record)
      return record
    },
    createCatalogImageAssets: async (rows) => {
      images.push(
        ...rows.map((row) => ({ ...row, id: `image_${++nextId}` })),
      )
    },
    updateCatalogImageAssets: async (rows) => {
      rows.forEach((row) => {
        const index = images.findIndex((asset) => asset.id === row.id)
        images[index] = row
      })
    },
  }

  return { repository, parts, colors, imports, images }
}

const source: CatalogSource = {
  categoriesCsv: "id,name\n1,Bricks\n",
  partsCsv: 'part_num,name,part_cat_id\n3001,"Brick, 2 x 4",1\n',
  colorsCsv: "id,name,rgb,is_trans\n5,Red,FF0000,0\n",
  manifestJson: JSON.stringify({
    retrievedAt: "2026-12-01T00:00:00.000Z",
    sourceVersion: "download-2026-12-01",
    license: "Commercial use with Rebrickable attribution",
    attribution: "Part data provided by Rebrickable",
  }),
}

test("importsCatalogRowsIdempotently", async () => {
  expect(importCatalogSource).toBeDefined()
  const state = createRepository()

  const first = await importCatalogSource!(state.repository, source)
  const second = await importCatalogSource!(state.repository, source)

  expect(first).toMatchObject({
    imported: 2,
    updated: 0,
    rejected: 0,
    unmatched: 0,
  })
  expect(second).toMatchObject({
    imported: 0,
    updated: 2,
    rejected: 0,
    unmatched: 0,
  })
  expect(state.parts).toHaveLength(1)
  expect(state.parts[0]).toMatchObject({
    part_number: "3001",
    name: "Brick, 2 x 4",
    category_name: "Bricks",
  })
  expect(state.colors).toHaveLength(1)
  expect(state.colors[0]).toMatchObject({
    rebrickable_id: 5,
    name: "Red",
    rgb: "FF0000",
    is_transparent: false,
  })
  expect(state.imports[0]).toMatchObject({
    source_url: "https://rebrickable.com/downloads/",
    retrieved_at: new Date("2026-12-01T00:00:00.000Z"),
    source_version: "download-2026-12-01",
    license: "Commercial use with Rebrickable attribution",
    attribution: "Part data provided by Rebrickable",
  })

  expect(state.imports[0].source_hash).toMatch(/^[a-f0-9]{64}$/)
})

test("rejectsImageStorageOutsideConfiguredDirectory", async () => {
  expect(importCatalogSource).toBeDefined()
  const state = createRepository()

  const report = await importCatalogSource!(state.repository, {
    ...source,
    imageStorageDirectory: "C:\\catalog-assets",
    imagesCsv:
      "part_num,storage_key,source_url,license,license_url,attribution,commercial_use\n3001,../outside.png,https://rebrickable.com/downloads/,Verified commercial permission,https://example.test/license,LDraw,true\n",
  })

  expect(report.rejected).toBe(1)
  expect(report.rejectedRows).toEqual([
    {
      file: "images.csv",
      row: 2,
      reason: "storage_key must be a normalized relative path",
    },
  ])
  expect(state.images).toHaveLength(0)
})

test("importsOnlyImagesPresentInConfiguredStorage", async () => {
  expect(importCatalogSource).toBeDefined()
  const state = createRepository()
  const storageDirectory = await mkdtemp(join(tmpdir(), "catalog-import-"))
  await mkdir(join(storageDirectory, "catalog"))
  await writeFile(join(storageDirectory, "catalog", "3001.png"), "image")

  try {
    const report = await importCatalogSource!(state.repository, {
      ...source,
      imageStorageDirectory: storageDirectory,
      imagesCsv:
        "part_num,storage_key,source_url,license,license_url,attribution,commercial_use\n3001,catalog/missing.png,https://rebrickable.com/downloads/,Verified commercial permission,https://example.test/license,LDraw,true\n3001,catalog/3001.png,https://rebrickable.com/downloads/,Verified commercial permission,https://example.test/license,LDraw,true\n",
    })

    expect(report).toMatchObject({
      imported: 3,
      rejected: 1,
    })
    expect(report.rejectedRows).toHaveLength(1)
    expect(report.rejectedRows[0].file).toBe("images.csv")
    expect(state.images).toHaveLength(1)
    expect(state.images[0].storage_key).toBe("catalog/3001.png")
  } finally {
    await rm(storageDirectory, { recursive: true, force: true })
  }
})

test("rejectsMalformedRows", async () => {
  expect(importCatalogSource).toBeDefined()
  const state = createRepository()

  const report = await importCatalogSource!(state.repository, {
    ...source,
    partsCsv: "part_num,name,part_cat_id\n,Missing part number,1\n",
    colorsCsv: "id,name,rgb,is_trans\n5,Invalid RGB,not-a-color,0\n",
  })

  expect(report.rejected).toBe(2)
  expect(report.rejectedRows).toEqual([
    {
      file: "parts.csv",
      row: 2,
      reason: "part_num is required",
    },
    {
      file: "colors.csv",
      row: 2,
      reason: "rgb must be six hexadecimal characters",
    },
  ])
  expect(state.parts).toHaveLength(0)
  expect(state.colors).toHaveLength(0)
})

test("reportsUnmatchedRows", async () => {
  expect(importCatalogSource).toBeDefined()
  const state = createRepository()

  const report = await importCatalogSource!(state.repository, {
    ...source,
    partsCsv: "part_num,name,part_cat_id\n3001,Unknown category,99\n",
  })

  expect(report.unmatched).toBe(1)
  expect(report.unmatchedRows).toEqual([
    {
      file: "parts.csv",
      row: 2,
      reason: "part_cat_id 99 is not present in part_categories.csv",
    },
  ])
  expect(state.parts).toHaveLength(0)
})

test("rejectsImageWithoutCommercialRights", async () => {
  expect(importCatalogSource).toBeDefined()
  const state = createRepository()

  const report = await importCatalogSource!(state.repository, {
    ...source,
    imagesCsv:
      "part_num,storage_key,source_url,license,license_url,attribution,commercial_use\n3001,catalog/3001.png,https://rebrickable.com/downloads/,unknown,,LDraw,false\n",
  })

  expect(report.rejected).toBe(1)
  expect(report.rejectedRows).toEqual([
    {
      file: "images.csv",
      row: 2,
      reason: "commercial-use rights must be explicitly confirmed",
    },
  ])
  expect(state.images).toHaveLength(0)
})
