import { Migration } from "@medusajs/framework/mikro-orm/migrations"

// The weekly tables have no rows yet, so new "not null" columns are safe.
export class Migration20261224120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table if exists "weekly_delivery" drop constraint if exists "weekly_delivery_status_check";`
    )
    this.addSql(
      `alter table if exists "weekly_delivery" add constraint "weekly_delivery_status_check" check ("status" in ('scheduled', 'preparing', 'out_for_delivery', 'delivered', 'missed', 'cancelled'));`
    )
    this.addSql(
      `alter table if exists "weekly_subscription" add column if not exists "checkout_id" text not null, add column if not exists "order_id" text not null, add column if not exists "bundle_id" text null, add column if not exists "bundle_title" text not null, add column if not exists "delivery_address" jsonb not null, add column if not exists "currency_code" text not null, add column if not exists "pricing" jsonb not null;`
    )
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_weekly_subscription_checkout_unique" ON "weekly_subscription" ("checkout_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `create table if not exists "weekly_checkout" ("id" text not null, "customer_id" text not null, "cart_id" text not null, "idempotency_key" text not null, "status" text check ("status" in ('open', 'completed', 'expired')) not null default 'open', "quote" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "weekly_checkout_pkey" primary key ("id"));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_checkout_customer_id" ON "weekly_checkout" ("customer_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_checkout_deleted_at" ON "weekly_checkout" ("deleted_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_weekly_checkout_cart_unique" ON "weekly_checkout" ("cart_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_weekly_checkout_open_key_unique" ON "weekly_checkout" ("idempotency_key") WHERE status = 'open' AND deleted_at IS NULL;`
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "weekly_checkout" cascade;`)
    this.addSql(`drop index if exists "IDX_weekly_subscription_checkout_unique";`)
    this.addSql(
      `alter table if exists "weekly_subscription" drop column if exists "checkout_id", drop column if exists "order_id", drop column if exists "bundle_id", drop column if exists "bundle_title", drop column if exists "delivery_address", drop column if exists "currency_code", drop column if exists "pricing";`
    )
    this.addSql(
      `alter table if exists "weekly_delivery" drop constraint if exists "weekly_delivery_status_check";`
    )
    this.addSql(
      `alter table if exists "weekly_delivery" add constraint "weekly_delivery_status_check" check ("status" in ('scheduled', 'preparing', 'delivered', 'cancelled'));`
    )
  }
}
