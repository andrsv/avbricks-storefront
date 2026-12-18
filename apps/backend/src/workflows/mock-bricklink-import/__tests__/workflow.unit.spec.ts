import { expect, jest, test } from "@jest/globals"
import {
  MOCK_BRICKLINK_FIXTURE,
  matchMockBricklinkFixture,
} from "../../../modules/mock-bricklink/fixture"
import {
  assertProductHandleAvailable,
  buildMockImportReview,
  filterInternalStoreProducts,
  getDefaultMockImportSelection,
  getRoleRecommendation,
  getSelectedImportableItems,
  localProductInventoryId,
  reconcileTenantProducts,
  runCompensableBatch,
  type MockBricklinkImportRun,
  type ImportRunUpdate,
  type ImportStateRecord,
} from "../logic"

const matchedItems = matchMockBricklinkFixture(
  MOCK_BRICKLINK_FIXTURE.filter(
    (item) => item.item.no !== "MOCK-FAKE-PART",
  ).map((item) => ({
    id: `catalog_${item.item.no}`,
    part_number: item.item.no,
    name: `Part ${item.item.no}`,
  })),
  [...new Set(MOCK_BRICKLINK_FIXTURE.map((item) => item.color_id))].map(
    (colorId) => ({
      id: `color_${colorId}`,
      rebrickable_id:
        colorId === 11
          ? 0
          : colorId === 7
            ? 1
            : colorId === 6
              ? 2
              : colorId === 39
                ? 3
                : colorId === 5
                  ? 4
                  : colorId === 3
                    ? 14
                    : 15,
    }),
  ),
)

function state(
  inventory_id: string,
  selected: boolean,
  disabled_reason: string | null = null,
): ImportStateRecord {
  return {
    inventory_id,
    selected,
    disabled_reason,
    catalog_part_id: null,
    product_id: null,
  }
}

test("builds local value differences and preserves eligible selections", () => {
  const rowId = String(matchedItems[0].source.inventory_id)
  const rows = buildMockImportReview(
    matchedItems.slice(0, 2),
    [state(rowId, true)],
    new Map([
      [
        rowId,
        {
          product_id: "prod_1",
          unit_price: "0.10",
          quantity: 4,
          currency_code: "eur",
        },
      ],
    ]),
  )

  expect(rows[0]).toMatchObject({
    selected: true,
    local: { unit_price: "0.10", quantity: 4, currency_code: "eur" },
  })
  expect(rows[0].differences).toEqual([
    { field: "unit_price", source_value: "0.12", local_value: "0.10" },
  ])
  expect(rows[1].differences).toHaveLength(2)
})

test("recommends remote direction for master while keeping it disabled", () => {
  expect(getRoleRecommendation("master")).toEqual({
    role: "master",
    direction: "update_remote_from_store",
    remote_update_enabled: false,
    store_update_enabled: true,
  })
})

test("recommends local direction for slave and keeps store updates enabled", () => {
  expect(getRoleRecommendation("slave")).toEqual({
    role: "slave",
    direction: "update_store_from_remote",
    remote_update_enabled: false,
    store_update_enabled: true,
  })
})

test("returns only selected catalog-matched records for local updates", () => {
  const enabledId = String(matchedItems[0].source.inventory_id)
  const disabled = { ...matchedItems[1], disabled_reason: "No match" }
  const selected = getSelectedImportableItems(
    [matchedItems[0], disabled],
    [state(enabledId, true), state(String(disabled.source.inventory_id), true)],
  )

  expect(selected).toEqual([matchedItems[0]])
})

test("matches tenant products to remote items and identifies local-only products", () => {
  const reconciliation = reconcileTenantProducts(
    matchedItems.slice(0, 1),
    [
      {
        inventory_id: "100001",
        selected: false,
        disabled_reason: null,
        catalog_part_id: "catalog_3001",
        product_id: "prod_1",
      },
    ],
    [
      {
        id: "prod_1",
        title: "Brick 2 x 4",
        catalog_part_id: "catalog_3001",
        catalog_color_id: "color_0",
        new_or_used: "N",
        managed_by_mock_import: true,
        local: {
          product_id: "prod_1",
          unit_price: "0.10",
          quantity: 3,
          currency_code: "eur",
          managed_by_mock_import: true,
        },
      },
      {
        id: "prod_shirt",
        title: "T-shirt",
        handle: "t-shirt",
        managed_by_mock_import: false,
        local: null,
      },
    ],
  )

  expect(reconciliation.localValuesByInventoryId.get("100001")).toMatchObject({
    product_id: "prod_1",
    unit_price: "0.10",
  })
  expect(reconciliation.localOnlyProducts).toEqual([
    {
      inventory_id: localProductInventoryId("prod_shirt"),
      product_id: "prod_shirt",
      title: "T-shirt",
      handle: "t-shirt",
      local: null,
      selected: true,
      shared_channel_only: true,
    },
  ])
})

test("includes channel-only products but excludes other tenants and channels", () => {
  const products = filterInternalStoreProducts(
    [
      {
        id: "prod_shirt",
        status: "published",
        sales_channels: [{ id: "default_channel" }],
      },
      {
        id: "prod_owned",
        status: "published",
        tenant_link: { tenant_id: "tenant_a" },
        sales_channels: [{ id: "default_channel" }],
      },
      {
        id: "prod_other_tenant",
        status: "published",
        tenant_link: { tenant_id: "tenant_b" },
        sales_channels: [{ id: "default_channel" }],
      },
      {
        id: "prod_other_channel",
        status: "published",
        sales_channels: [{ id: "another_channel" }],
      },
      {
        id: "prod_draft",
        status: "draft",
        sales_channels: [{ id: "default_channel" }],
      },
    ],
    "tenant_a",
    "default_channel",
  )

  expect(products.map((product) => product.id)).toEqual([
    "prod_shirt",
    "prod_owned",
  ])
})

test("defaults remote additions and mock-managed differences to selected", () => {
  const [remoteItem] = matchedItems
  const newProductRow = buildMockImportReview(
    [remoteItem],
    [],
    new Map(),
  )[0]
  const managedExistingRow = buildMockImportReview(
    [remoteItem],
    [],
    new Map([
      [
        String(remoteItem.source.inventory_id),
        {
          product_id: "prod_1",
          unit_price: "0.10",
          quantity: 3,
          currency_code: "eur",
          managed_by_mock_import: true,
        },
      ],
    ]),
  )[0]
  const manuallyManagedExistingRow = {
    ...managedExistingRow,
    local: { ...managedExistingRow.local!, managed_by_mock_import: false },
  }

  expect(getDefaultMockImportSelection(newProductRow)).toBe(true)
  expect(getDefaultMockImportSelection(managedExistingRow)).toBe(true)
  expect(getDefaultMockImportSelection(manuallyManagedExistingRow)).toBe(false)
})

function createRun(): MockBricklinkImportRun {
  return {
    id: "run_1",
    tenant_id: "tenant_a",
    status: "running",
    selected_count: 2,
    completed_count: 0,
    failure_message: null,
    rollback_failure_message: null,
  }
}

test("records progress and completion for a successful selected batch", async () => {
  const run = createRun()
  const updates: ImportRunUpdate[] = []
  const updateRun = jest.fn(
    async (_runId: string, update: ImportRunUpdate) => {
      updates.push(update)
      Object.assign(run, update)
      return run
    },
  )

  const result = await runCompensableBatch(
    ["first", "second"],
    run,
    updateRun,
    async () => undefined,
  )

  expect(result).toMatchObject({
    processed_count: 2,
    run: { status: "completed", selected_count: 2, completed_count: 2 },
  })
  expect(updates).toEqual([
    { completed_count: 1 },
    { completed_count: 2 },
    { status: "completed", completed_count: 2 },
  ])
})

test("restores writes in reverse order before recording a failed run", async () => {
  const run = createRun()
  const commerceState = new Map([
    ["first", "old first"],
    ["second", "old second"],
  ])
  const updateRun = jest.fn(
    async (_runId: string, update: ImportRunUpdate) => {
      Object.assign(run, update)
      return run
    },
  )
  const apply = jest.fn(
    async (
      item: string,
      registerCompensation: (compensation: () => Promise<void>) => void,
    ) => {
      const previous = commerceState.get(item)!
      registerCompensation(async () => {
        commerceState.set(item, previous)
      })
      commerceState.set(item, `new ${item}`)
      if (item === "second") {
        throw new Error("injected selected item failure")
      }
    },
  )

  await expect(
    runCompensableBatch(["first", "second"], run, updateRun, apply),
  ).rejects.toThrow("injected selected item failure")

  expect(apply).toHaveBeenCalledTimes(2)
  expect(commerceState).toEqual(
    new Map([
      ["first", "old first"],
      ["second", "old second"],
    ]),
  )
  expect(run).toMatchObject({
    status: "failed",
    completed_count: 1,
    failure_message: "injected selected item failure",
    rollback_failure_message: null,
  })
})

test("surfaces and persists rollback failure instead of claiming the batch failed cleanly", async () => {
  const run = createRun()
  const updateRun = jest.fn(
    async (_runId: string, update: ImportRunUpdate) => {
      Object.assign(run, update)
      return run
    },
  )

  await expect(
    runCompensableBatch(
      ["first"],
      run,
      updateRun,
      async (_item, registerCompensation) => {
        registerCompensation(async () => {
          throw new Error("injected restore failure")
        })
        throw new Error("injected selected item failure")
      },
    ),
  ).rejects.toThrow("Compensation failed: injected restore failure")

  expect(run).toMatchObject({
    status: "rollback_failed",
    completed_count: 0,
    failure_message: "injected selected item failure",
    rollback_failure_message: "injected restore failure",
  })
})

test("rejects a Product handle collision instead of reusing an unowned Product", () => {
  expect(() =>
    assertProductHandleAvailable("mock-bricklink-collision", [
      { id: "unrelated_product" },
    ]),
  ).toThrow("not owned by this import group")
})

test("runs local batch logic without any outbound request", async () => {
  const fetchSpy = jest.spyOn(global, "fetch")
  try {
    await runCompensableBatch(
      ["selected"],
      createRun(),
      async (_runId, update) =>
        ({ ...createRun(), ...update, status: update.status ?? "running" }),
      async () => undefined,
    )
    expect(fetchSpy).not.toHaveBeenCalled()
  } finally {
    fetchSpy.mockRestore()
  }
})
