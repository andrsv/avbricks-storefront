import { expect, test } from "@jest/globals"
import { toCatalogExceptionViewModel } from "../view-model"

const exception = {
  id: "exception_1",
  source_file: "parts.csv",
  source_row: 2,
  source_key: "3001",
  source_version: "source-v1",
  validation_reason: "Unknown category",
  status: "held" as const,
}

test("displays source evidence and available review actions for a held row", () => {
  expect(toCatalogExceptionViewModel(exception)).toEqual({
    id: "exception_1",
    title: "3001 — parts.csv row 2",
    sourceFile: "parts.csv",
    sourceRow: 2,
    sourceKey: "3001",
    sourceVersion: "source-v1",
    validationReason: "Unknown category",
    status: "held",
    availableActions: ["reject", "resolve"],
  })
})

test("does not offer actions for an already rejected row", () => {
  expect(
    toCatalogExceptionViewModel({ ...exception, status: "rejected" }),
  ).toMatchObject({
    status: "rejected",
    availableActions: [],
  })
})

test("does not offer actions for an already resolved row", () => {
  expect(
    toCatalogExceptionViewModel({ ...exception, status: "resolved" }),
  ).toMatchObject({
    status: "resolved",
    availableActions: [],
  })
})
