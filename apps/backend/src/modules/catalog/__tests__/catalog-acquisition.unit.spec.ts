import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rename,
  rm,
  writeFile,
} from "node:fs/promises"
import { join } from "node:path"
import { expect, jest, test } from "@jest/globals"

const yazl = require("yazl")
const {
  DEFAULT_METADATA_URL,
  acquireCatalog,
  buildLDrawUrl,
  readColorIds,
  replaceFiles,
  requireHttpsUrl,
  sha256,
} = require("../../../../scripts/catalog-acquisition.cjs")

const root = join(__dirname, "catalog-acquisition-")
const timestamp = "2026-12-09T12:00:00.000Z"

async function createZip(files: Record<string, string>) {
  const zip = new yazl.ZipFile()
  for (const [name, content] of Object.entries(files)) {
    zip.addBuffer(Buffer.from(content), name)
  }
  const chunks: Buffer[] = []
  return new Promise<Buffer>((resolve, reject) => {
    zip.outputStream.on("data", (chunk: Buffer) => chunks.push(chunk))
    zip.outputStream.on("error", reject)
    zip.outputStream.on("end", () => resolve(Buffer.concat(chunks)))
    zip.end()
  })
}

function response(buffer: Buffer, url: string) {
  return {
    status: 200,
    ok: true,
    url,
    headers: { get: () => null },
    arrayBuffer: async () =>
      buffer.buffer.slice(
        buffer.byteOffset,
        buffer.byteOffset + buffer.byteLength,
      ),
  }
}

function metadataFiles(colorsCsv = "id,name,rgb,is_trans\n5,Red,FF0000,0\n") {
  return {
    "parts.csv": "part_num,name,part_cat_id\n3001,Brick,1\n",
    "colors.csv": colorsCsv,
    "part_categories.csv": "id,name\n1,Bricks\n",
  }
}

async function withOutputDirectory(
  callback: (directory: string) => Promise<void>,
) {
  const directory = await mkdtemp(`${root}${process.pid}-`)
  try {
    await callback(directory)
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

test("restores the original target when the staged rename fails", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const stagingDirectory = join(outputDirectory, "stage")
    const targetPath = join(outputDirectory, "parts.csv")
    const stagedPath = join(stagingDirectory, "parts.csv")
    await mkdir(stagingDirectory)
    await writeFile(targetPath, "previous valid file")
    await writeFile(stagedPath, "replacement file")

    await expect(
      replaceFiles(
        [{ stagedPath, targetPath }],
        stagingDirectory,
        {
          rename: async (source: string, destination: string) => {
            if (source === stagedPath) {
              throw new Error("staged rename failed")
            }
            return rename(source, destination)
          },
        },
      ),
    ).rejects.toThrow("staged rename failed")

    expect(await readFile(targetPath, "utf8")).toBe("previous valid file")
  })
})

test("reports the original and rollback failures while attempting remaining restores", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const stagingDirectory = join(outputDirectory, "stage")
    const firstTarget = join(outputDirectory, "parts.csv")
    const secondTarget = join(outputDirectory, "colors.csv")
    const firstStaged = join(stagingDirectory, "parts.csv")
    const secondStaged = join(stagingDirectory, "colors.csv")
    const secondBackup = join(stagingDirectory, "backups", "1.bak")
    await mkdir(stagingDirectory)
    await writeFile(firstTarget, "previous parts")
    await writeFile(secondTarget, "previous colors")
    await writeFile(firstStaged, "new parts")
    await writeFile(secondStaged, "new colors")

    const stagedRenameFailure = new Error("second staged rename failed")
    let remainingRestoreAttempted = false
    let failedTargetRemovalAttempted = false
    let failedBackupRestoreAttempted = false
    let caughtError: unknown
    try {
      await replaceFiles(
        [
          { stagedPath: firstStaged, targetPath: firstTarget },
          { stagedPath: secondStaged, targetPath: secondTarget },
        ],
        stagingDirectory,
        {
          rename: async (source: string, destination: string) => {
            if (source === secondStaged) {
              throw stagedRenameFailure
            }
            if (source === secondBackup && destination === secondTarget) {
              failedBackupRestoreAttempted = true
              throw new Error("second backup restore failed")
            }
            if (source.includes("backups") && destination === firstTarget) {
              remainingRestoreAttempted = true
            }
            return rename(source, destination)
          },
          rm: async (path: string, options: { force: boolean }) => {
            if (path === secondTarget) {
              failedTargetRemovalAttempted = true
              throw new Error("partial target removal failed")
            }
            return rm(path, options)
          },
        },
      )
    } catch (error) {
      caughtError = error
    }

    expect(caughtError).toBeInstanceOf(AggregateError)
    const aggregateError = caughtError as AggregateError
    expect(aggregateError.errors[0]).toBe(stagedRenameFailure)
    expect(aggregateError.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ message: expect.stringContaining("partial target removal failed") }),
        expect.objectContaining({ message: expect.stringContaining("second backup restore failed") }),
      ]),
    )
    expect(failedTargetRemovalAttempted).toBe(true)
    expect(failedBackupRestoreAttempted).toBe(true)
    expect(remainingRestoreAttempted).toBe(true)
    expect(await readFile(firstTarget, "utf8")).toBe("previous parts")
  })
})

test("extracts required metadata and records archive and file provenance", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const metadataZip = await createZip(metadataFiles())
    const colorZip = await createZip({ "parts/3001.dat": "ldraw part" })
    const fetchImpl = jest.fn(async (url: string) =>
      response(
        url === DEFAULT_METADATA_URL ? metadataZip : colorZip,
        url,
      ),
    )

    const report = await acquireCatalog({
      outputDirectory,
      fetchImpl,
      now: () => new Date(timestamp),
    })
    const manifest = JSON.parse(
      await readFile(join(outputDirectory, "download-manifest.json"), "utf8"),
    )

    expect(await readFile(join(outputDirectory, "parts.csv"), "utf8")).toBe(
      metadataFiles()["parts.csv"],
    )
    expect(manifest.metadata).toMatchObject({
      status: "succeeded",
      sourceUrl: DEFAULT_METADATA_URL,
      retrievedAt: timestamp,
      archive: {
        path: "archives/metadata/all_downloads.zip",
        size: metadataZip.length,
        sha256: sha256(metadataZip),
      },
      files: {
        "parts.csv": {
          size: Buffer.byteLength(metadataFiles()["parts.csv"]),
          sha256: sha256(Buffer.from(metadataFiles()["parts.csv"])),
        },
      },
    })
    expect(report.colors[0].status).toBe("succeeded")
  })
})

test("invalid or incomplete metadata archives leave staged files unchanged", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const existing = "existing known-good metadata\n"
    await writeFile(join(outputDirectory, "parts.csv"), existing)
    const invalidZip = Buffer.from("not a zip")
    await expect(
      acquireCatalog({
        outputDirectory,
        fetchImpl: async (url: string) => response(invalidZip, url),
      }),
    ).rejects.toThrow("Metadata acquisition failed")
    expect(await readFile(join(outputDirectory, "parts.csv"), "utf8")).toBe(
      existing,
    )

    const incompleteZip = await createZip({
      "parts.csv": metadataFiles()["parts.csv"],
      "colors.csv": metadataFiles()["colors.csv"],
    })
    await expect(
      acquireCatalog({
        outputDirectory,
        fetchImpl: async (url: string) => response(incompleteZip, url),
      }),
    ).rejects.toThrow("missing required part_categories.csv")
    expect(await readFile(join(outputDirectory, "parts.csv"), "utf8")).toBe(
      existing,
    )
  })
})

test("rejects insecure URLs and path-traversal ZIP entries", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    expect(() => requireHttpsUrl("http://example.test/catalog.zip")).toThrow(
      "must use HTTPS",
    )
    const fetchImpl = jest.fn(async (url: string) =>
      response(
        await createZip({
          "../parts.csv": "malicious",
          "colors.csv": "id,name\n5,Red\n",
          "part_categories.csv": "id,name\n1,Bricks\n",
        }),
        url,
      ),
    )

    await expect(
      acquireCatalog({ outputDirectory, metadataUrl: "http://example.test/a.zip", fetchImpl }),
    ).rejects.toThrow("must use HTTPS")
    expect(fetchImpl).not.toHaveBeenCalled()
    await expect(
      acquireCatalog({ outputDirectory, fetchImpl }),
    ).rejects.toThrow(/invalid relative path|Unsafe ZIP entry path/)
    expect(await readFile(join(outputDirectory, "download-manifest.json"), "utf8"))
      .toContain('"status": "failed"')
  })
})

test("constructs LDraw URLs only from numeric color IDs", () => {
  expect(buildLDrawUrl(320)).toBe(
    "https://cdn.rebrickable.com/media/downloads/ldraw/parts_320.zip",
  )
  expect(() => buildLDrawUrl("dark-red")).toThrow("safe integer")
})

test("skips negative color sentinels while retaining color ID zero", () => {
  const colorIds = readColorIds(
    "id,name,rgb,is_trans\n-1,[Unknown],000000,0\n0,Black,05131D,0\n5,Red,FF0000,0\n",
  )

  expect(colorIds).toEqual(["0", "5"])
  expect(buildLDrawUrl(colorIds[0])).toBe(
    "https://cdn.rebrickable.com/media/downloads/ldraw/parts_0.zip",
  )
})

test("hashes each LDraw archive and reports its color provenance", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const metadataZip = await createZip(metadataFiles())
    const colorZip = await createZip({ "3001.dat": "synthetic image archive entry" })
    const fetchImpl = async (url: string) =>
      response(url === DEFAULT_METADATA_URL ? metadataZip : colorZip, url)
    const report = await acquireCatalog({
      outputDirectory,
      fetchImpl,
      now: () => new Date(timestamp),
    })
    const manifest = JSON.parse(
      await readFile(join(outputDirectory, "download-manifest.json"), "utf8"),
    )
    const archivePath = join(
      outputDirectory,
      "archives",
      "ldraw",
      "parts_5.zip",
    )

    expect(manifest.colors["5"]).toMatchObject({
      status: "succeeded",
      sourceUrl: buildLDrawUrl(5),
      retrievedAt: timestamp,
      path: "archives/ldraw/parts_5.zip",
      size: colorZip.length,
      sha256: sha256(colorZip),
    })
    expect(await readFile(archivePath)).toEqual(colorZip)
    expect(report.colors).toEqual([
      { colorId: "5", status: "succeeded", reused: false, sha256: sha256(colorZip) },
    ])
  })
})

test("continues after one color fails and retries only that color", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const metadataZip = await createZip(
      metadataFiles("id,name,rgb,is_trans\n5,Red,FF0000,0\n6,Blue,0000FF,0\n"),
    )
    const goodArchive = await createZip({ "parts/part.dat": "usable" })
    const calls: string[] = []
    let failSix = true
    const fetchImpl = async (url: string) => {
      calls.push(url)
      if (url === DEFAULT_METADATA_URL) {
        return response(metadataZip, url)
      }
      if (url.endsWith("parts_6.zip") && failSix) {
        return {
          status: 503,
          ok: false,
          url,
          headers: { get: () => null },
          arrayBuffer: async () => new ArrayBuffer(0),
        }
      }
      return response(goodArchive, url)
    }

    const first = await acquireCatalog({ outputDirectory, fetchImpl })
    expect(first.colors.map((color: { status: string }) => color.status)).toEqual([
      "succeeded",
      "failed",
    ])
    const successfulArchivePath = join(
      outputDirectory,
      "archives",
      "ldraw",
      "parts_5.zip",
    )
    const successfulArchive = await readFile(successfulArchivePath)
    failSix = false
    const second = await acquireCatalog({ outputDirectory, fetchImpl })

    expect(second.colors).toMatchObject([
      { colorId: "5", status: "succeeded", reused: true },
      { colorId: "6", status: "succeeded", reused: false },
    ])
    expect(await readFile(successfulArchivePath)).toEqual(successfulArchive)
    expect(calls.filter((url) => url.endsWith("parts_5.zip"))).toHaveLength(1)
    expect(calls.filter((url) => url.endsWith("parts_6.zip"))).toHaveLength(2)
  })
})

test("does not replace a successful color archive when its retry is invalid", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const metadataZip = await createZip(metadataFiles())
    const goodArchive = await createZip({ "part.dat": "known-good" })
    const firstFetch = async (url: string) =>
      response(url === DEFAULT_METADATA_URL ? metadataZip : goodArchive, url)
    await acquireCatalog({ outputDirectory, fetchImpl: firstFetch })
    const manifestPath = join(outputDirectory, "download-manifest.json")
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"))
    manifest.colors["5"].status = "failed"
    await writeFile(manifestPath, JSON.stringify(manifest))

    const retryFetch = async (url: string) =>
      response(
        url === DEFAULT_METADATA_URL ? metadataZip : Buffer.from("broken archive"),
        url,
      )
    const report = await acquireCatalog({
      outputDirectory,
      fetchImpl: retryFetch,
    })

    expect(report.colors[0].status).toBe("failed")
    expect(
      await readFile(join(outputDirectory, "archives", "ldraw", "parts_5.zip")),
    ).toEqual(goodArchive)
  })
})

test("withholds image-import data when rights evidence is absent", async () => {
  await withOutputDirectory(async (outputDirectory) => {
    const metadataZip = await createZip(metadataFiles())
    const colorZip = await createZip({ "parts/part.dat": "unregistered archive" })
    const fetchImpl = async (url: string) =>
      response(url === DEFAULT_METADATA_URL ? metadataZip : colorZip, url)

    await acquireCatalog({ outputDirectory, fetchImpl })
    const files = await readdir(outputDirectory)
    const manifest = JSON.parse(
      await readFile(join(outputDirectory, "download-manifest.json"), "utf8"),
    )

    expect(files).not.toContain("images.csv")
    expect(manifest).not.toHaveProperty("imageImport")
    expect(manifest).not.toHaveProperty("rights")
  })
})
