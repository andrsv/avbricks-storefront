import { expect, jest, test } from "@jest/globals"
import {
  DEFAULT_TENANT_SYNC_ROLE,
  TENANT_SYNC_ROLES,
} from "../../tenant/models/tenant"
import MockBricklinkModuleService from "../service"
import type { MockBricklinkImportGroupRecord } from "../service"
import type { MockBricklinkImportRun } from "../../../workflows/mock-bricklink-import/logic"

type ImportItem = {
  id: string
  tenant_id: string
  inventory_id: string
  catalog_part_id: string | null
  selected: boolean
  disabled_reason: string | null
  product_id: string | null
  removed_tenant_link: boolean
  removed_sales_channel_id: string | null
}

function createService(overrides: object) {
  return Object.assign(
    Object.create(MockBricklinkModuleService.prototype),
    {
      baseRepository_: {
        transaction: async (callback: (manager: object) => Promise<unknown>) =>
          callback({}),
      },
    },
    overrides,
  )
}

function makeItem(
  tenantId: string,
  inventoryId: string,
  overrides: Partial<ImportItem> = {},
): ImportItem {
  return {
    id: `${tenantId}_${inventoryId}`,
    tenant_id: tenantId,
    inventory_id: inventoryId,
    catalog_part_id: "catalog_part_3001",
    selected: true,
    disabled_reason: null,
    product_id: "prod_imported",
    removed_tenant_link: false,
    removed_sales_channel_id: null,
    ...overrides,
  }
}

test("declares only master/slave sync roles and defaults the tenant to slave", () => {
  expect(TENANT_SYNC_ROLES).toEqual(["master", "slave"])
  expect(DEFAULT_TENANT_SYNC_ROLE).toBe("slave")
})

test("persists owner-visible import run status, progress, and failure details", async () => {
  const createdRun: MockBricklinkImportRun = {
    id: "run_1",
    tenant_id: "tenant_a",
    status: "running" as const,
    selected_count: 2,
    completed_count: 0,
    failure_message: null,
    rollback_failure_message: null,
  }
  const create = jest
    .fn<(value: Record<string, unknown>) => Promise<MockBricklinkImportRun>>()
    .mockResolvedValue(createdRun)
  const update = jest.fn<
    (value: Record<string, unknown>) => Promise<MockBricklinkImportRun>
  >()
    .mockResolvedValue({
      ...createdRun,
      status: "rollback_failed",
      completed_count: 1,
      failure_message: "Selected write failed",
      rollback_failure_message: "Restore failed",
    })
  const list = jest
    .fn<(...args: unknown[]) => Promise<MockBricklinkImportRun[]>>()
    .mockResolvedValue([createdRun])
  const service = createService({
    createMockBricklinkImportRuns: create,
    updateMockBricklinkImportRuns: update,
    listMockBricklinkImportRuns: list,
  })

  await service.createImportRun("tenant_a", 2)
  await service.updateImportRun("run_1", {
    status: "rollback_failed",
    completed_count: 1,
    failure_message: "Selected write failed",
    rollback_failure_message: "Restore failed",
  })
  await service.listRunsForTenant("tenant_a")

  expect(create).toHaveBeenCalledWith({
    tenant_id: "tenant_a",
    status: "running",
    selected_count: 2,
    completed_count: 0,
    failure_message: null,
    rollback_failure_message: null,
  })
  expect(update).toHaveBeenCalledWith({
    id: "run_1",
    status: "rollback_failed",
    completed_count: 1,
    failure_message: "Selected write failed",
    rollback_failure_message: "Restore failed",
  })
  expect(list).toHaveBeenCalledWith(
    { tenant_id: "tenant_a" },
    { order: { created_at: "DESC" }, take: 20 },
  )
})

test("upserts on tenant and stable inventory identity while preserving selection", async () => {
  const existing = makeItem("tenant_a", "bl_inv_1")
  const list = jest
    .fn<
      (filters: { tenant_id: string; inventory_id: string }) => Promise<ImportItem[]>
    >()
    .mockImplementation(
      async (filters) =>
        filters.tenant_id === existing.tenant_id &&
        filters.inventory_id === existing.inventory_id
          ? [existing]
          : [],
    )
  const update = jest.fn<
    (value: Partial<ImportItem>) => Promise<Partial<ImportItem>>
  >(async (value) => ({
    ...existing,
    ...value,
  }))
  const create = jest.fn<
    (value: Partial<ImportItem>) => Promise<Partial<ImportItem>>
  >(async (value) => ({
    ...value,
    id: "new_import_item",
  }))
  const service = createService({
    listMockBricklinkImportItems: list,
    updateMockBricklinkImportItems: update,
    createMockBricklinkImportItems: create,
  })

  await service.upsertImportItems("tenant_a", [
    {
      inventory_id: "bl_inv_1",
      catalog_part_id: "catalog_part_3001",
      disabled_reason: null,
    },
  ])
  await service.upsertImportItems("tenant_b", [
    {
      inventory_id: "bl_inv_1",
      catalog_part_id: "catalog_part_3001",
      disabled_reason: null,
    },
  ])
  await service.upsertImportItems("tenant_a", [
    {
      inventory_id: "bl_inv_1",
      catalog_part_id: "catalog_part_3001",
      disabled_reason: null,
      product_id: null,
    },
  ])

  expect(list).toHaveBeenNthCalledWith(
    1,
    { tenant_id: "tenant_a", inventory_id: "bl_inv_1" },
    {},
    expect.anything(),
  )
  expect(update).toHaveBeenCalledWith(
    expect.objectContaining({ id: existing.id, selected: true }),
    expect.anything(),
  )
  expect(create).toHaveBeenCalledWith(
    expect.objectContaining({
      tenant_id: "tenant_b",
      inventory_id: "bl_inv_1",
      selected: false,
    }),
    expect.anything(),
  )
  expect(update).toHaveBeenLastCalledWith(
    expect.objectContaining({ id: existing.id, product_id: null }),
    expect.anything(),
  )
})

test("selection ignores disabled items and updates only the requested tenant", async () => {
  const matched = makeItem("tenant_a", "bl_inv_1")
  const unmatched = makeItem("tenant_a", "bl_fake", {
    catalog_part_id: null,
    disabled_reason: "No catalog match",
    selected: false,
  })
  const update = jest.fn<
    (value: Partial<ImportItem>) => Promise<Partial<ImportItem>>
  >(async (value) => value)
  const service = createService({
    listMockBricklinkImportItems: jest
      .fn<() => Promise<ImportItem[]>>()
      .mockResolvedValue([matched, unmatched]),
    updateMockBricklinkImportItems: update,
  })

  await service.setSelection("tenant_a", ["bl_inv_1", "bl_fake"])

  expect(service.listMockBricklinkImportItems).toHaveBeenCalledWith(
    { tenant_id: "tenant_a" },
    {},
    expect.anything(),
  )
  expect(update).toHaveBeenNthCalledWith(
    1,
    { id: matched.id, selected: true },
    expect.anything(),
  )
  expect(update).toHaveBeenNthCalledWith(
    2,
    { id: unmatched.id, selected: false },
    expect.anything(),
  )
})

test("restores removed ownership and sales-channel relation state on rollback", async () => {
  const removed = makeItem("tenant_a", "local-product:prod_shirt", {
    removed_tenant_link: false,
    removed_sales_channel_id: "sc_default",
  })
  const update = jest.fn<
    (value: Partial<ImportItem>) => Promise<Partial<ImportItem>>
  >(async (value) => ({ ...removed, ...value }))
  const service = createService({
    listMockBricklinkImportItems: jest
      .fn<() => Promise<ImportItem[]>>()
      .mockResolvedValue([removed]),
    updateMockBricklinkImportItems: update,
  })

  await service.restoreImportItems("tenant_a", [removed.inventory_id], [
    removed,
  ])

  expect(update).toHaveBeenCalledWith(
    expect.objectContaining({
      id: removed.id,
      removed_tenant_link: false,
      removed_sales_channel_id: "sc_default",
    }),
    expect.anything(),
  )
})

test("removes review records for the requested tenant only", async () => {
  const records = [
    makeItem("tenant_a", "bl_inv_1"),
    makeItem("tenant_a", "bl_inv_2"),
  ]
  const remove = jest.fn()
  const service = createService({
    listMockBricklinkImportItems: jest
      .fn<() => Promise<ImportItem[]>>()
      .mockResolvedValue(records),
    deleteMockBricklinkImportItems: remove,
    listMockBricklinkImportGroups: jest
      .fn<() => Promise<MockBricklinkImportGroupRecord[]>>()
      .mockResolvedValue([]),
  })

  await service.removeForTenant("tenant_a")

  expect(service.listMockBricklinkImportItems).toHaveBeenCalledWith(
    { tenant_id: "tenant_a" },
    {},
    expect.anything(),
  )
  expect(remove).toHaveBeenCalledWith(
    records.map((record) => record.id),
    expect.anything(),
  )
  expect(service.listMockBricklinkImportGroups).toHaveBeenCalledWith(
    { tenant_id: "tenant_a" },
    {},
    expect.anything(),
  )
})

test("persists one tenant-scoped group identity and distinct source positions", async () => {
  const identity = {
    catalog_part_id: "catalog_part_3001",
    color_id: 11,
    new_or_used: "N" as const,
    unit_price: "0.12",
  }
  const createdGroup: MockBricklinkImportGroupRecord = {
    id: "group_a",
    tenant_id: "tenant_a",
    ...identity,
    product_id: null,
  }
  const createGroup = jest
    .fn<(...args: unknown[]) => Promise<MockBricklinkImportGroupRecord>>()
    .mockResolvedValue(createdGroup)
  const listGroups = jest
    .fn<(...args: unknown[]) => Promise<MockBricklinkImportGroupRecord[]>>()
    .mockResolvedValue([createdGroup])
  const createItem = jest.fn<
    (value: Record<string, unknown>) => Promise<Record<string, unknown>>
  >(async (value) => ({ id: "item_1", ...value }))
  const listItems = jest
    .fn<(...args: unknown[]) => Promise<ImportItem[]>>()
    .mockResolvedValue([])
  const service = createService({
    createMockBricklinkImportGroups: createGroup,
    listMockBricklinkImportGroups: listGroups,
    listMockBricklinkImportItems: listItems,
    createMockBricklinkImportItems: createItem,
  })

  await service.createImportGroup("tenant_a", identity)
  await service.upsertImportItems("tenant_a", [
    {
      inventory_id: "source_lot_a",
      catalog_part_id: identity.catalog_part_id,
      selected: true,
      disabled_reason: null,
      group_id: createdGroup.id,
      storage_position: "A-1",
    },
    {
      inventory_id: "source_lot_b",
      catalog_part_id: identity.catalog_part_id,
      selected: true,
      disabled_reason: null,
      group_id: createdGroup.id,
      storage_position: "B-2",
    },
  ])
  await service.findGroup("tenant_a", identity)

  expect(createGroup).toHaveBeenCalledWith(
    {
      tenant_id: "tenant_a",
      ...identity,
      product_id: null,
    },
    expect.anything(),
  )
  expect(createItem).toHaveBeenNthCalledWith(
    1,
    expect.objectContaining({
      tenant_id: "tenant_a",
      inventory_id: "source_lot_a",
      group_id: "group_a",
      storage_position: "A-1",
    }),
    expect.anything(),
  )
  expect(createItem).toHaveBeenNthCalledWith(
    2,
    expect.objectContaining({
      tenant_id: "tenant_a",
      inventory_id: "source_lot_b",
      group_id: "group_a",
      storage_position: "B-2",
    }),
    expect.anything(),
  )
  expect(listGroups).toHaveBeenCalledWith(
    {
      tenant_id: "tenant_a",
      ...identity,
    },
    {},
    expect.anything(),
  )
})

test("removes only groups owned by the requested tenant during reset", async () => {
  const tenantGroups: MockBricklinkImportGroupRecord[] = [
    {
      id: "group_a",
      tenant_id: "tenant_a",
      catalog_part_id: "catalog_part_3001",
      color_id: 11,
      new_or_used: "N",
      unit_price: "0.12",
      product_id: "prod_a",
    },
  ]
  const removeGroups = jest.fn()
  const service = createService({
    listMockBricklinkImportGroups: jest
      .fn<() => Promise<MockBricklinkImportGroupRecord[]>>()
      .mockResolvedValue(tenantGroups),
    deleteMockBricklinkImportGroups: removeGroups,
  })

  await service.removeGroupsForTenant("tenant_a")

  expect(service.listMockBricklinkImportGroups).toHaveBeenCalledWith(
    { tenant_id: "tenant_a" },
    {},
    expect.anything(),
  )
  expect(removeGroups).toHaveBeenCalledWith(["group_a"], expect.anything())
})
