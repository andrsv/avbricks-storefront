import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261212220000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "mock_bricklink_import_run" ("id" text not null, "tenant_id" text not null, "status" text check ("status" in ('running', 'completed', 'failed', 'rollback_failed')) not null default 'running', "selected_count" integer not null default 0, "completed_count" integer not null default 0, "failure_message" text null, "rollback_failure_message" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mock_bricklink_import_run_pkey" primary key ("id"));`,
    )
    this.addSql(
      `create index if not exists "IDX_mock_bricklink_import_run_tenant_id_created_at" on "mock_bricklink_import_run" ("tenant_id", "created_at") where deleted_at is null;`,
    )
    this.addSql(
      `create index if not exists "IDX_mock_bricklink_import_run_deleted_at" on "mock_bricklink_import_run" ("deleted_at") where deleted_at is null;`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(
      `drop table if exists "mock_bricklink_import_run" cascade;`,
    )
  }
}
