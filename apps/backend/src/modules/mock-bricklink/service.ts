import type { Context } from "@medusajs/framework/types"
import {
  InjectTransactionManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import MockBricklinkImportItem from "./models/mock-bricklink-import-item"
import MockBricklinkImportGroup from "./models/mock-bricklink-import-group"
import MockBricklinkImportRun from "./models/mock-bricklink-import-run"
import type { ImportRunUpdate, MockBricklinkImportRun as ImportRun } from "../../workflows/mock-bricklink-import/logic"

export type MockBricklinkImportItemInput = {
  inventory_id: string
  catalog_part_id: string | null
  selected?: boolean
  disabled_reason: string | null
  product_id?: string | null
  group_id?: string | null
  storage_position?: string | null
  removed_tenant_link?: boolean
  removed_sales_channel_id?: string | null
}

export type MockBricklinkImportGroupIdentity = {
  catalog_part_id: string
  color_id: number
  new_or_used: "N" | "U"
  unit_price: string
}

export type MockBricklinkImportGroupRecord =
  MockBricklinkImportGroupIdentity & {
    id: string
    tenant_id: string
    product_id: string | null
  }

type ImportItemRecord = MockBricklinkImportItemInput & {
  id: string
  tenant_id: string
}

type ImportRunRecord = ImportRun & {
  updated_at: Date
  deleted_at: Date | null
}

type TransactionContext = Context

class MockBricklinkModuleService extends MedusaService({
  MockBricklinkImportItem,
  MockBricklinkImportGroup,
  MockBricklinkImportRun,
}) {
  async createImportRun(tenantId: string, selectedCount: number) {
    if (!tenantId || selectedCount < 0) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A tenant and non-negative selected count are required for an import run",
      )
    }

    return this.createMockBricklinkImportRuns({
      tenant_id: tenantId,
      status: "running",
      selected_count: selectedCount,
      completed_count: 0,
      failure_message: null,
      rollback_failure_message: null,
    }) as Promise<ImportRunRecord>
  }

  async updateImportRun(runId: string, update: ImportRunUpdate) {
    return this.updateMockBricklinkImportRuns({
      id: runId,
      ...update,
    }) as Promise<ImportRunRecord>
  }

  async listRunsForTenant(tenantId: string, limit = 20) {
    return (await this.listMockBricklinkImportRuns(
      { tenant_id: tenantId },
      {
        order: { created_at: "DESC" },
        take: limit,
      },
    )) as ImportRunRecord[]
  }

  @InjectTransactionManager()
  async upsertImportItems(
    tenantId: string,
    items: MockBricklinkImportItemInput[],
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    if (!tenantId || !Array.isArray(items)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A tenant and import-item list are required",
      )
    }

    const saved: ImportItemRecord[] = []
    for (const item of items) {
      if (!item.inventory_id) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "Every import item requires a stable inventory_id",
        )
      }

      const current = await this.listMockBricklinkImportItems(
        { tenant_id: tenantId, inventory_id: item.inventory_id },
        {},
        sharedContext,
      )
      const values = {
        tenant_id: tenantId,
        inventory_id: item.inventory_id,
        catalog_part_id: item.catalog_part_id,
        selected: item.selected ?? current[0]?.selected ?? false,
        disabled_reason: item.disabled_reason,
        product_id:
          item.product_id !== undefined
            ? item.product_id
            : current[0]?.product_id ?? null,
        group_id:
          item.group_id !== undefined
            ? item.group_id
            : current[0]?.group_id ?? null,
        storage_position:
          item.storage_position !== undefined
            ? item.storage_position
            : current[0]?.storage_position ?? null,
        removed_tenant_link:
          item.removed_tenant_link ??
          current[0]?.removed_tenant_link ??
          false,
        removed_sales_channel_id:
          item.removed_sales_channel_id !== undefined
            ? item.removed_sales_channel_id
            : current[0]?.removed_sales_channel_id ?? null,
      }
      const record = current[0]
        ? await this.updateMockBricklinkImportItems(
            { id: current[0].id, ...values },
            sharedContext,
          )
        : await this.createMockBricklinkImportItems(values, sharedContext)
      saved.push(record as ImportItemRecord)
    }

    return saved
  }

  @InjectTransactionManager()
  async setSelection(
    tenantId: string,
    inventoryIds: string[],
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const records = await this.listMockBricklinkImportItems(
      { tenant_id: tenantId },
      {},
      sharedContext,
    )
    const requestedIds = new Set(inventoryIds)
    const knownIds = new Set(records.map((record) => record.inventory_id))
    for (const inventoryId of requestedIds) {
      if (!knownIds.has(inventoryId)) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Unknown mock import inventory_id: ${inventoryId}`,
        )
      }
    }

    const changed = []
    const selectedGroupIds = new Set(
      records
        .filter((record) => requestedIds.has(record.inventory_id))
        .map((record) => record.group_id)
        .filter((groupId): groupId is string => Boolean(groupId)),
    )
    for (const record of records) {
      const selected =
        !record.disabled_reason &&
        (requestedIds.has(record.inventory_id) ||
          Boolean(record.group_id && selectedGroupIds.has(record.group_id)))
      if (selected && record.group_id) {
        selectedGroupIds.add(record.group_id)
      }
      changed.push(
        await this.updateMockBricklinkImportItems(
          { id: record.id, selected },
          sharedContext,
        ),
      )
    }
    return changed
  }

  @InjectTransactionManager()
  async listGroupsForTenant(
    tenantId: string,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    return this.listMockBricklinkImportGroups(
      { tenant_id: tenantId },
      {
        order: {
          catalog_part_id: "ASC",
          color_id: "ASC",
          new_or_used: "ASC",
          unit_price: "ASC",
        },
      },
      sharedContext,
    )
  }

  @InjectTransactionManager()
  async findGroup(
    tenantId: string,
    identity: MockBricklinkImportGroupIdentity,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const groups = await this.listMockBricklinkImportGroups(
      {
        tenant_id: tenantId,
        catalog_part_id: identity.catalog_part_id,
        color_id: identity.color_id,
        new_or_used: identity.new_or_used,
        unit_price: identity.unit_price,
      },
      {},
      sharedContext,
    )
    return (groups[0] as MockBricklinkImportGroupRecord | undefined) ?? null
  }

  @InjectTransactionManager()
  async createImportGroup(
    tenantId: string,
    identity: MockBricklinkImportGroupIdentity,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    if (!tenantId || !identity.catalog_part_id || !identity.unit_price) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "A tenant and complete mock import group identity are required",
      )
    }
    return this.createMockBricklinkImportGroups(
      {
        tenant_id: tenantId,
        ...identity,
        product_id: null,
      },
      sharedContext,
    ) as Promise<MockBricklinkImportGroupRecord>
  }

  @InjectTransactionManager()
  async setGroupProduct(
    tenantId: string,
    groupId: string,
    productId: string | null,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const groups = await this.listMockBricklinkImportGroups(
      { id: groupId, tenant_id: tenantId },
      {},
      sharedContext,
    )
    if (!groups[0]) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        "The tenant-owned mock import group was not found",
      )
    }
    const group = groups[0] as MockBricklinkImportGroupRecord
    if (group.product_id && productId && group.product_id !== productId) {
      throw new MedusaError(
        MedusaError.Types.CONFLICT,
        "The tenant-owned mock import group already owns another Product",
      )
    }
    return this.updateMockBricklinkImportGroups(
      { id: groupId, product_id: productId },
      sharedContext,
    )
  }

  @InjectTransactionManager()
  async removeGroupsForTenant(
    tenantId: string,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const groups = await this.listMockBricklinkImportGroups(
      { tenant_id: tenantId },
      {},
      sharedContext,
    )
    if (groups.length) {
      await this.deleteMockBricklinkImportGroups(
        groups.map((group) => group.id),
        sharedContext,
      )
    }
    return groups as MockBricklinkImportGroupRecord[]
  }

  @InjectTransactionManager()
  async removeGroup(
    tenantId: string,
    groupId: string,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const groups = await this.listMockBricklinkImportGroups(
      { id: groupId, tenant_id: tenantId },
      {},
      sharedContext,
    )
    if (groups.length) {
      await this.deleteMockBricklinkImportGroups(
        groups.map((group) => group.id),
        sharedContext,
      )
    }
  }

  @InjectTransactionManager()
  async restoreImportItems(
    tenantId: string,
    inventoryIds: string[],
    previousItems: ImportItemRecord[],
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const currentItems = (await this.listMockBricklinkImportItems(
      { tenant_id: tenantId, inventory_id: inventoryIds },
      {},
      sharedContext,
    )) as ImportItemRecord[]
    const previousByInventoryId = new Map(
      previousItems.map((item) => [item.inventory_id, item]),
    )
    const previousIds = new Set(previousByInventoryId.keys())
    const createdIds = currentItems
      .filter((item) => !previousIds.has(item.inventory_id))
      .map((item) => item.id)
    if (createdIds.length) {
      await this.deleteMockBricklinkImportItems(createdIds, sharedContext)
    }

    for (const previous of previousItems) {
      const current = currentItems.find(
        (item) => item.inventory_id === previous.inventory_id,
      )
      const values = {
        tenant_id: tenantId,
        inventory_id: previous.inventory_id,
        catalog_part_id: previous.catalog_part_id,
        selected: previous.selected,
        disabled_reason: previous.disabled_reason,
        product_id: previous.product_id,
        group_id: previous.group_id,
        storage_position: previous.storage_position,
        removed_tenant_link: previous.removed_tenant_link ?? false,
        removed_sales_channel_id: previous.removed_sales_channel_id ?? null,
      }
      if (current) {
        await this.updateMockBricklinkImportItems(
          { id: current.id, ...values },
          sharedContext,
        )
      } else {
        await this.createMockBricklinkImportItems(values, sharedContext)
      }
    }
  }

  @InjectTransactionManager()
  async listForTenant(
    tenantId: string,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    return this.listMockBricklinkImportItems(
      { tenant_id: tenantId },
      { order: { inventory_id: "ASC" } },
      sharedContext,
    )
  }

  @InjectTransactionManager()
  async removeForTenant(
    tenantId: string,
    @MedusaContext() sharedContext: TransactionContext = {},
  ) {
    const records = await this.listMockBricklinkImportItems(
      { tenant_id: tenantId },
      {},
      sharedContext,
    )
    if (records.length) {
      await this.deleteMockBricklinkImportItems(
        records.map((record) => record.id),
        sharedContext,
      )
    }
    await this.removeGroupsForTenant(tenantId, sharedContext)
  }
}

export default MockBricklinkModuleService
