import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261207123021 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "catalog_import" add column "held_count" integer not null default 0;`,
    )
    this.addSql(
      `create table "catalog_import_exception" ("id" text not null, "catalog_import_id" text not null, "source_file" text not null, "source_row" integer not null, "source_key" text not null, "source_version" text not null, "validation_reason" text not null, "status" text check ("status" in ('held', 'rejected', 'resolved')) not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_import_exception_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create index "IDX_catalog_import_exception_deleted_at" on "catalog_import_exception" ("deleted_at") where deleted_at is null;`,
    )
    this.addSql(
      `create table "catalog_import_exception_review" ("id" text not null, "exception_id" text not null, "actor_id" text not null, "action" text check ("action" in ('reject', 'resolve')) not null, "resulting_status" text check ("resulting_status" in ('rejected', 'resolved')) not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_import_exception_review_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create index "IDX_catalog_import_exception_review_deleted_at" on "catalog_import_exception_review" ("deleted_at") where deleted_at is null;`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table "catalog_import_exception_review";`)
    this.addSql(`drop table "catalog_import_exception";`)
    this.addSql(`alter table "catalog_import" drop column "held_count";`)
  }
}
