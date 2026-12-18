import { expect, test } from "@jest/globals"
import {
  toMockBricklinkViewModel,
  type MockBricklinkReviewRecord,
} from "../view-model"

const matched: MockBricklinkReviewRecord = {
  inventory_id: "100001",
  source: {
    inventory_id: 100001,
    item: { no: "3001", type: "PART" },
    color_id: 11,
    quantity: 4,
    unit_price: "0.12",
    new_or_used: "N",
  },
  catalog_part_id: "catalog_3001",
  catalog_color_id: "color_0",
  disabled_reason: null,
  selected: true,
  local: {
    product_id: "prod_1",
    unit_price: "0.10",
    quantity: 3,
    currency_code: "eur",
    managed_by_mock_import: true,
  },
  differences: [
    { field: "unit_price", source_value: "0.12", local_value: "0.10" },
    { field: "quantity", source_value: 4, local_value: 3 },
  ],
}

const unmatched: MockBricklinkReviewRecord = {
  ...matched,
  inventory_id: "199999",
  source: {
    ...matched.source,
    inventory_id: 199999,
    item: { no: "MOCK-FAKE-PART", type: "PART" },
  },
  catalog_part_id: null,
  catalog_color_id: null,
  disabled_reason: "No catalog part matches this BrickLink identity",
  selected: false,
  local: null,
  differences: [
    { field: "unit_price", source_value: "9.99", local_value: null },
    { field: "quantity", source_value: 1, local_value: null },
  ],
}

test("maps difference fields and keeps matched catalog items selectable", () => {
  const view = toMockBricklinkViewModel([matched], "slave")

  expect(view.rows[0]).toMatchObject({
    canSelect: true,
    selected: true,
    kind: "existing",
    differenceFields: ["unit_price", "quantity"],
    local: { currency_code: "eur" },
  })
  expect(view.addRows).toHaveLength(0)
  expect(view.existingRows).toHaveLength(1)
})

test("disables unmatched fixture items and exposes the disabled reason", () => {
  const view = toMockBricklinkViewModel([unmatched], "slave")

  expect(view.rows[0]).toMatchObject({
    canSelect: false,
    selected: false,
    disabledReason: "No catalog part matches this BrickLink identity",
  })
})

test("shows the role-specific recommendation and never enables remote updates", () => {
  expect(toMockBricklinkViewModel([], "master")).toMatchObject({
    recommendation: "Update remote data from store data",
    storeUpdateEnabled: true,
    remoteUpdateEnabled: false,
  })
  expect(toMockBricklinkViewModel([], "slave")).toMatchObject({
    recommendation: "Update store data from received mock data",
    storeUpdateEnabled: true,
    remoteUpdateEnabled: false,
  })
})

test("keeps local-only products separate and marks them for storefront removal", () => {
  const view = toMockBricklinkViewModel([], "slave", [], [
    {
      inventory_id: "local-product:prod_shirt",
      product_id: "prod_shirt",
      title: "T-shirt",
      handle: "t-shirt",
      local: null,
      selected: true,
      shared_channel_only: true,
    },
  ])

  expect(view.localOnlyRows[0]).toMatchObject({
    kind: "remove",
    canSelect: true,
    selected: true,
    title: "T-shirt",
    shared_channel_only: true,
  })
})

test("consolidates same-item lots into one row with summed quantity and positions", () => {
  const firstLot: MockBricklinkReviewRecord = {
    ...matched,
    inventory_id: "100001",
    storage_position: "A-1",
    selected: true,
    source: {
      ...matched.source,
      inventory_id: 100001,
      quantity: 3,
      storage_position: "A-1",
    },
    local: {
      ...matched.local!,
      unit_price: "0.12",
      quantity: 7,
    },
    differences: [],
  }
  const secondLot: MockBricklinkReviewRecord = {
    ...firstLot,
    inventory_id: "100002",
    storage_position: "B-2",
    source: {
      ...firstLot.source,
      inventory_id: 100002,
      quantity: 4,
      storage_position: "B-2",
    },
  }

  const view = toMockBricklinkViewModel([firstLot, secondLot], "slave")

  expect(view.rows).toHaveLength(1)
  expect(view.rows[0]).toMatchObject({
    inventory_ids: ["100001", "100002"],
    source: { quantity: 7 },
    positions: ["A-1", "B-2"],
    selected: true,
    canSelect: true,
    differences: [],
  })
  expect(view.rows[0].source_lots).toEqual([
    { inventory_id: "100001", quantity: 3, storage_position: "A-1" },
    { inventory_id: "100002", quantity: 4, storage_position: "B-2" },
  ])
})

test("displays import-run status, progress, and compensation failure details", () => {
  const view = toMockBricklinkViewModel([], "slave", [
    {
      id: "run_rollback",
      status: "rollback_failed",
      selected_count: 3,
      completed_count: 1,
      failure_message: "Selected write failed",
      rollback_failure_message: "Inventory restoration failed",
    },
    {
      id: "run_complete",
      status: "completed",
      selected_count: 2,
      completed_count: 2,
      failure_message: null,
      rollback_failure_message: null,
    },
  ])

  expect(view.runs).toEqual([
    expect.objectContaining({
      id: "run_rollback",
      status: "rollback_failed",
      progress: "1/3",
      failure_message: "Selected write failed",
      rollback_failure_message: "Inventory restoration failed",
    }),
    expect.objectContaining({
      id: "run_complete",
      status: "completed",
      progress: "2/2",
    }),
  ])
})
