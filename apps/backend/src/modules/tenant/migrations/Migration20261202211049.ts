import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261202211049 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "tenant_membership" drop constraint if exists "tenant_membership_tenant_id_seller_id_unique";`);
    this.addSql(`alter table if exists "tenant_invitation" drop constraint if exists "tenant_invitation_token_hash_unique";`);
    this.addSql(`alter table if exists "tenant" drop constraint if exists "tenant_domain_unique";`);
    this.addSql(`alter table if exists "tenant" drop constraint if exists "tenant_slug_unique";`);
    this.addSql(`create table if not exists "tenant" ("id" text not null, "name" text not null, "slug" text not null, "domain" text not null, "status" text check ("status" in ('active', 'suspended')) not null default 'active', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tenant_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_slug_unique" ON "tenant" ("slug") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_domain_unique" ON "tenant" ("domain") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_deleted_at" ON "tenant" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tenant_invitation" ("id" text not null, "tenant_id" text not null, "email" text not null, "role" text check ("role" in ('owner', 'staff')) not null, "token_hash" text not null, "expires_at" timestamptz not null, "accepted_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tenant_invitation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_invitation_tenant_id" ON "tenant_invitation" ("tenant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_invitation_email" ON "tenant_invitation" ("email") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_invitation_token_hash_unique" ON "tenant_invitation" ("token_hash") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_invitation_deleted_at" ON "tenant_invitation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_invitation_tenant_id_email" ON "tenant_invitation" ("tenant_id", "email") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "tenant_membership" ("id" text not null, "tenant_id" text not null, "seller_id" text not null, "role" text check ("role" in ('owner', 'staff')) not null, "status" text check ("status" in ('active', 'suspended')) not null default 'active', "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tenant_membership_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_membership_tenant_id" ON "tenant_membership" ("tenant_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_membership_seller_id" ON "tenant_membership" ("seller_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tenant_membership_deleted_at" ON "tenant_membership" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_tenant_membership_tenant_id_seller_id_unique" ON "tenant_membership" ("tenant_id", "seller_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "tenant" cascade;`);

    this.addSql(`drop table if exists "tenant_invitation" cascade;`);

    this.addSql(`drop table if exists "tenant_membership" cascade;`);
  }

}
