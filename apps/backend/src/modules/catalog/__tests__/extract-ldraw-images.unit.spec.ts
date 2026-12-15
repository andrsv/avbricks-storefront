import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises"
import { join } from "node:path"
import { expect, test } from "@jest/globals"

const yazl = require("yazl")
const {
  extractLDrawImages,
  parseColorMappings,
} = require("../../../../scripts/extract-ldraw-images.cjs")

const root = join(__dirname, "extract-ldraw-images-")
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0])
const rights = {
  verified: true,
  verified_at: "2026-12-14T00:00:00.000Z",
  license: "Verified Rebrickable image-use permission",
  license_url: "https://example.test/permission",
  attribution: "Required source attribution",
  commercial_use: true,
}

async function createZip(files: Record<string, Buffer | string>) {
  const zip = new yazl.ZipFile()
  for (const [name, content] of Object.entries(files)) {
    zip.addBuffer(Buffer.isBuffer(content) ? content : Buffer.from(content), name)
  }
  const chunks: Buffer[] = []
  return new Promise<Buffer>((resolve, reject) => {
    zip.outputStream.on("data", (chunk: Buffer) => chunks.push(chunk))
    zip.outputStream.on("error", reject)
    zip.outputStream.on("end", () => resolve(Buffer.concat(chunks)))
    zip.end()
  })
}

async function createSource(sourceDirectory: string, files: Record<string, Buffer | string>) {
  const archive = await createZip(files)
  await mkdir(join(sourceDirectory, "archives", "ldraw"), { recursive: true })
  await writeFile(join(sourceDirectory, "parts.csv"), "part_num,name,part_cat_id\n3001,Brick,1\n")
  await writeFile(join(sourceDirectory, "colors.csv"), "id,name,rgb,is_trans\n15,Red,FF0000,0\n")
  await writeFile(
    join(sourceDirectory, "download-manifest.json"),
    JSON.stringify({
      version: 1,
      colors: {
        "15": {
          status: "succeeded",
          sourceUrl: "https://cdn.rebrickable.com/media/downloads/ldraw/parts_15.zip",
          path: "archives/ldraw/parts_15.zip",
          size: archive.length,
          sha256: require("node:crypto").createHash("sha256").update(archive).digest("hex"),
        },
      },
    }),
  )
  await writeFile(
    join(sourceDirectory, "color_mappings.csv"),
    'id,ext_system,ext_id,is_export_id,ext_descr\n15,BL,5,True,"Red, standard"\n',
  )
  await writeFile(join(sourceDirectory, "image-rights.json"), JSON.stringify(rights))
  await writeFile(join(sourceDirectory, "archives", "ldraw", "parts_15.zip"), archive)
}

async function withDirectories(
  callback: (sourceDirectory: string, imageStorageDirectory: string) => Promise<void>,
) {
  const directory = await mkdtemp(`${root}${process.pid}-`)
  const sourceDirectory = join(directory, "source")
  const imageStorageDirectory = join(directory, "images")
  await mkdir(sourceDirectory)
  try {
    await callback(sourceDirectory, imageStorageDirectory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

test("extracts color-specific part images and generates catalog and BrickLink manifests", async () => {
  await withDirectories(async (sourceDirectory, imageStorageDirectory) => {
    await createSource(sourceDirectory, {
      "3001.png": png,
      "3001.dat": "LDraw geometry is not an image",
      "unknown.png": png,
    })

    const report = await extractLDrawImages({
      sourceDirectory,
      imageStorageDirectory,
    })

    expect(report).toMatchObject({
      archivesProcessed: 1,
      imagesExtracted: 1,
      unmappedColorIds: [],
    })
    expect(
      await readFile(join(imageStorageDirectory, "ldraw", "15", "3001.png")),
    ).toEqual(png)
    expect(await readFile(join(sourceDirectory, "images.csv"), "utf8")).toContain(
      "3001,15,ldraw/15/3001.png",
    )
    expect(
      await readFile(join(sourceDirectory, "bricklink-color-crosswalk.csv"), "utf8"),
    ).toContain("15,5,Red,mapped")
  })
})

test("refuses image extraction until a verified rights file is supplied", async () => {
  await withDirectories(async (sourceDirectory, imageStorageDirectory) => {
    await createSource(sourceDirectory, { "3001.png": png })
    await rm(join(sourceDirectory, "image-rights.json"))

    await expect(
      extractLDrawImages({ sourceDirectory, imageStorageDirectory }),
    ).rejects.toThrow("image-rights.json")
    await expect(readFile(join(sourceDirectory, "images.csv"))).rejects.toMatchObject({
      code: "ENOENT",
    })
  })
})

test("downloads and saves the official color crosswalk when it is absent", async () => {
  await withDirectories(async (sourceDirectory, imageStorageDirectory) => {
    await createSource(sourceDirectory, { "3001.png": png })
    await rm(join(sourceDirectory, "color_mappings.csv"))

    const csv = Buffer.from(
      "id,ext_system,ext_id,is_export_id\n15,BL,5,True\n15,BL,6,False\n",
    )
    const zipped = require("node:zlib").gzipSync(csv)
    const fetchImpl = async () => ({
      status: 200,
      ok: true,
      url: "https://cdn.rebrickable.com/media/downloads/color_mappings.csv.gz",
      headers: { get: () => null },
      arrayBuffer: async () =>
        zipped.buffer.slice(
          zipped.byteOffset,
          zipped.byteOffset + zipped.byteLength,
        ),
    })

    await extractLDrawImages({
      sourceDirectory,
      imageStorageDirectory,
      fetchImpl,
    })

    expect(await readFile(join(sourceDirectory, "color_mappings.csv"), "utf8")).toContain(
      "15,BL,5,True",
    )
    expect(
      await readFile(join(sourceDirectory, "bricklink-color-crosswalk.csv"), "utf8"),
    ).toContain("15,5,Red,mapped")
  })
})

test("marks multiple BrickLink export IDs as ambiguous instead of choosing one", () => {
  const mappings = parseColorMappings(
    "id,ext_system,ext_id,is_export_id\n15,BL,5,True\n15,BL,6,True\n15,BL,7,False\n-1,BL,,True\n",
  )

  expect(mappings.mapped.has(15)).toBe(false)
  expect(mappings.ambiguous.has(15)).toBe(true)
})

test("rejects an archive that no longer matches the acquisition manifest", async () => {
  await withDirectories(async (sourceDirectory, imageStorageDirectory) => {
    await createSource(sourceDirectory, { "3001.png": png })
    await writeFile(
      join(sourceDirectory, "archives", "ldraw", "parts_15.zip"),
      Buffer.from("modified archive"),
    )

    await expect(
      extractLDrawImages({ sourceDirectory, imageStorageDirectory }),
    ).rejects.toThrow("does not match its recorded size")
    await expect(readFile(join(sourceDirectory, "images.csv"))).rejects.toMatchObject({
      code: "ENOENT",
    })
  })
})
