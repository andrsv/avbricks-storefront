import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261214104524 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "catalog_image_asset" add column if not exists "rebrickable_color_id" integer null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "catalog_image_asset" drop column if exists "rebrickable_color_id";`);
  }

}
