import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261215090915 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "mock_bricklink_import_item" add column if not exists "removed_tenant_link" boolean not null default false, add column if not exists "removed_sales_channel_id" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "mock_bricklink_import_item" drop column if exists "removed_tenant_link", drop column if exists "removed_sales_channel_id";`);
  }

}
