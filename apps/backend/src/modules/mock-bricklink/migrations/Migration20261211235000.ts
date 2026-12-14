import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261211235000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "mock_bricklink_import_item" add column if not exists "group_id" text null;`,
    )
    this.addSql(
      `alter table if exists "mock_bricklink_import_item" add column if not exists "storage_position" text null;`,
    )
    this.addSql(
      `create index if not exists "IDX_mock_bricklink_import_item_group_id" on "mock_bricklink_import_item" ("group_id") where deleted_at is null;`,
    )
    this.addSql(
      `create table if not exists "mock_bricklink_import_group" ("id" text not null, "tenant_id" text not null, "catalog_part_id" text not null, "color_id" integer not null, "new_or_used" text check ("new_or_used" in ('N', 'U')) not null, "unit_price" text not null, "product_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mock_bricklink_import_group_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create index if not exists "IDX_mock_bricklink_import_group_tenant_id" on "mock_bricklink_import_group" ("tenant_id") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_mock_bricklink_import_group_deleted_at" on "mock_bricklink_import_group" ("deleted_at") where deleted_at is null;`,
    )
    this.addSql(
      `create unique index if not exists "IDX_mock_bricklink_import_group_identity_unique" on "mock_bricklink_import_group" ("tenant_id", "catalog_part_id", "color_id", "new_or_used", "unit_price") where deleted_at is null;`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(
      `drop table if exists "mock_bricklink_import_group" cascade;`,
    )
    this.addSql(
      `drop index if exists "IDX_mock_bricklink_import_item_group_id";`,
    )
    this.addSql(
      `alter table if exists "mock_bricklink_import_item" drop column if exists "group_id";`,
    )
    this.addSql(
      `alter table if exists "mock_bricklink_import_item" drop column if exists "storage_position";`,
    )
  }
}
