import { expect, jest, test } from "@jest/globals"
import CatalogModuleService from "../service"

type Exception = {
  id: string
  catalog_import_id: string
  source_file: string
  source_key: string
  source_version: string
  status: "held" | "rejected" | "resolved"
}

function createService(overrides: object) {
  return Object.assign(Object.create(CatalogModuleService.prototype), {
    baseRepository_: {
      transaction: async (callback: (manager: object) => Promise<unknown>) =>
        callback({}),
    },
    ...overrides,
  })
}

const heldException: Exception = {
  id: "exception_1",
  catalog_import_id: "import_1",
  source_file: "parts.csv",
  source_key: "3001",
  source_version: "source-v1",
  status: "held",
}

test("rejects a held exception and appends its Admin review atomically", async () => {
  const service = createService({
    retrieveCatalogImportException: jest
      .fn<() => Promise<Exception>>()
      .mockResolvedValue(heldException),
    retrieveCatalogImport: jest.fn<() => Promise<object>>().mockResolvedValue({
      id: "import_1",
      held_count: 1,
      rejected_count: 0,
    }),
    updateCatalogImportExceptions: jest.fn(),
    updateCatalogImports: jest.fn(),
    createCatalogImportExceptionReviews: jest.fn(),
  })

  await expect(
    service.reviewImportException({
      exceptionId: heldException.id,
      actorId: "admin-user-1",
      action: "reject",
    }),
  ).resolves.toMatchObject({ status: "rejected" })

  expect(service.updateCatalogImportExceptions).toHaveBeenCalledWith(
    { id: heldException.id, status: "rejected" },
    expect.anything(),
  )
  expect(service.updateCatalogImports).toHaveBeenCalledWith(
    { id: "import_1", held_count: 0, rejected_count: 1 },
    expect.anything(),
  )
  expect(service.createCatalogImportExceptionReviews).toHaveBeenCalledWith(
    expect.objectContaining({
      exception_id: heldException.id,
      actor_id: "admin-user-1",
      action: "reject",
      resulting_status: "rejected",
    }),
    expect.anything(),
  )
})

test("rejects repeated review transitions without writing history", async () => {
  const service = createService({
    retrieveCatalogImportException: jest
      .fn<() => Promise<Exception>>()
      .mockResolvedValue({ ...heldException, status: "rejected" }),
    updateCatalogImportExceptions: jest.fn(),
    updateCatalogImports: jest.fn(),
    createCatalogImportExceptionReviews: jest.fn(),
  })

  await expect(
    service.reviewImportException({
      exceptionId: heldException.id,
      actorId: "admin-user-1",
      action: "reject",
    }),
  ).rejects.toThrow("Only held catalog exceptions can be reviewed")
  expect(service.updateCatalogImportExceptions).not.toHaveBeenCalled()
  expect(service.createCatalogImportExceptionReviews).not.toHaveBeenCalled()
})

test("does not resolve an exception until corrected rows are re-imported", async () => {
  const service = createService({
    retrieveCatalogImportException: jest
      .fn<() => Promise<Exception>>()
      .mockResolvedValue(heldException),
    retrieveCatalogImport: jest.fn<() => Promise<object>>().mockResolvedValue({
      id: "import_1",
      created_at: new Date("2026-12-01T00:00:00.000Z"),
      held_count: 1,
      rejected_count: 0,
    }),
    listCatalogParts: jest.fn<() => Promise<never[]>>().mockResolvedValue([]),
    updateCatalogImportExceptions: jest.fn(),
    createCatalogImportExceptionReviews: jest.fn(),
  })

  await expect(
    service.reviewImportException({
      exceptionId: heldException.id,
      actorId: "admin-user-1",
      action: "resolve",
    }),
  ).rejects.toThrow(
    "Corrected source data must be re-imported and validated before resolving this exception",
  )
  expect(service.updateCatalogImportExceptions).not.toHaveBeenCalled()
  expect(service.createCatalogImportExceptionReviews).not.toHaveBeenCalled()
})

test("resolves an exception after a later import accepts its source key", async () => {
  const service = createService({
    retrieveCatalogImportException: jest
      .fn<() => Promise<Exception>>()
      .mockResolvedValue(heldException),
    retrieveCatalogImport: jest
      .fn<() => Promise<Record<string, unknown>>>()
      .mockResolvedValueOnce({
        id: "import_1",
        source_version: "source-v1",
        created_at: new Date("2026-12-01T00:00:00.000Z"),
        held_count: 1,
        rejected_count: 0,
      })
      .mockResolvedValueOnce({
        id: "import_2",
        source_version: "source-v1",
        created_at: new Date("2026-12-02T00:00:00.000Z"),
      })
      .mockResolvedValueOnce({
        id: "import_1",
        held_count: 1,
        rejected_count: 0,
      }),
    listCatalogParts: jest
      .fn<() => Promise<Array<{ source_import_id: string }>>>()
      .mockResolvedValue([{ source_import_id: "import_2" }]),
    updateCatalogImportExceptions: jest.fn(),
    updateCatalogImports: jest.fn(),
    createCatalogImportExceptionReviews: jest.fn(),
  })

  await expect(
    service.reviewImportException({
      exceptionId: heldException.id,
      actorId: "admin-user-1",
      action: "resolve",
    }),
  ).resolves.toMatchObject({ status: "resolved" })
  expect(service.updateCatalogImports).toHaveBeenCalledWith(
    { id: "import_1", held_count: 0, rejected_count: 0 },
    expect.anything(),
  )
  expect(service.createCatalogImportExceptionReviews).toHaveBeenCalledWith(
    expect.objectContaining({
      action: "resolve",
      resulting_status: "resolved",
    }),
    expect.anything(),
  )
})
