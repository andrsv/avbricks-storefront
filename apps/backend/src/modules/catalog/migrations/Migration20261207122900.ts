import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261207122900 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "catalog_import" ("id" text not null, "source_name" text not null, "source_url" text not null, "retrieved_at" timestamptz not null, "source_version" text not null, "source_hash" text not null, "license" text not null, "attribution" text not null, "imported_count" integer not null, "updated_count" integer not null, "rejected_count" integer not null, "unmatched_count" integer not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_import_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create index if not exists "IDX_catalog_import_deleted_at" on "catalog_import" ("deleted_at") where deleted_at is null;`,
    )

    this.addSql(
      `create table if not exists "catalog_part" ("id" text not null, "part_number" text not null, "name" text not null, "category_id" text not null, "category_name" text not null, "source_import_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_part_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create unique index if not exists "IDX_catalog_part_part_number_unique" on "catalog_part" ("part_number") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_catalog_part_deleted_at" on "catalog_part" ("deleted_at") where deleted_at is null;`,
    )

    this.addSql(
      `create table if not exists "catalog_color" ("id" text not null, "rebrickable_id" integer not null, "name" text not null, "rgb" text not null, "is_transparent" boolean not null, "source_import_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_color_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create unique index if not exists "IDX_catalog_color_rebrickable_id_unique" on "catalog_color" ("rebrickable_id") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_catalog_color_deleted_at" on "catalog_color" ("deleted_at") where deleted_at is null;`,
    )

    this.addSql(
      `create table if not exists "catalog_image_asset" ("id" text not null, "part_number" text not null, "storage_key" text not null, "source_url" text not null, "license" text not null, "license_url" text not null, "attribution" text not null, "commercial_use" boolean not null, "source_import_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_image_asset_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create unique index if not exists "IDX_catalog_image_asset_storage_key_unique" on "catalog_image_asset" ("storage_key") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_catalog_image_asset_deleted_at" on "catalog_image_asset" ("deleted_at") where deleted_at is null;`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "catalog_image_asset";`)
    this.addSql(`drop table if exists "catalog_color";`)
    this.addSql(`drop table if exists "catalog_part";`)
    this.addSql(`drop table if exists "catalog_import";`)
  }
}
