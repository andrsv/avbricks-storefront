import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261211221727 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "tenant" add column if not exists "sync_role" text check ("sync_role" in ('master', 'slave')) not null default 'slave';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "tenant" drop column if exists "sync_role";`);
  }

}
