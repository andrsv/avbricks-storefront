import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211221746 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "mock_bricklink_import_item" drop constraint if exists "mock_bricklink_import_item_tenant_id_inventory_id_unique";`);
    this.addSql(`create table if not exists "mock_bricklink_import_item" ("id" text not null, "tenant_id" text not null, "inventory_id" text not null, "catalog_part_id" text null, "selected" boolean not null default false, "disabled_reason" text null, "product_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mock_bricklink_import_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mock_bricklink_import_item_tenant_id" ON "mock_bricklink_import_item" ("tenant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mock_bricklink_import_item_deleted_at" ON "mock_bricklink_import_item" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mock_bricklink_import_item_tenant_id_inventory_id_unique" ON "mock_bricklink_import_item" ("tenant_id", "inventory_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "mock_bricklink_import_item" cascade;`);
  }

}
