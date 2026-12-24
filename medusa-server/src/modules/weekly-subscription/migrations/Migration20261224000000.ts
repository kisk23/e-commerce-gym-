import { Migration } from "@medusajs/framework/mikro-orm/migrations"

export class Migration20261224000000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table if not exists "weekly_plan" ("id" text not null, "title" text not null, "price_amount" numeric not null, "duration_weeks" integer not null, "discount_percentage" integer not null default 0, "free_delivery" boolean not null default false, "benefits_text" text null, "rank" integer not null default 0, "is_active" boolean not null default true, "raw_price_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "weekly_plan_pkey" primary key ("id"), constraint weekly_plan_duration_weeks_check check (duration_weeks >= 1), constraint weekly_plan_discount_percentage_check check (discount_percentage >= 0 and discount_percentage <= 99));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_plan_deleted_at" ON "weekly_plan" ("deleted_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `create table if not exists "weekly_subscription" ("id" text not null, "customer_id" text not null, "plan_id" text not null, "items" jsonb not null, "delivery_day" text check ("delivery_day" in ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')) not null, "number_of_weeks" integer not null, "status" text check ("status" in ('pending', 'active', 'paused', 'completed', 'cancelled')) not null default 'pending', "start_date" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "weekly_subscription_pkey" primary key ("id"), constraint weekly_subscription_number_of_weeks_check check (number_of_weeks >= 1));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_subscription_customer_id" ON "weekly_subscription" ("customer_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_subscription_plan_id" ON "weekly_subscription" ("plan_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_subscription_deleted_at" ON "weekly_subscription" ("deleted_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `create table if not exists "weekly_delivery" ("id" text not null, "subscription_id" text not null, "week_number" integer not null, "scheduled_date" text not null, "status" text check ("status" in ('scheduled', 'preparing', 'delivered', 'cancelled')) not null default 'scheduled', "add_ons" jsonb null, "is_skipped" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "weekly_delivery_pkey" primary key ("id"), constraint weekly_delivery_week_number_check check (week_number >= 1));`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_delivery_subscription_id" ON "weekly_delivery" ("subscription_id") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE INDEX IF NOT EXISTS "IDX_weekly_delivery_deleted_at" ON "weekly_delivery" ("deleted_at") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_weekly_delivery_subscription_week_unique" ON "weekly_delivery" ("subscription_id", "week_number") WHERE deleted_at IS NULL;`
    )
    this.addSql(
      `alter table "weekly_subscription" add constraint "weekly_subscription_plan_id_foreign" foreign key ("plan_id") references "weekly_plan" ("id") on update cascade;`
    )
    this.addSql(
      `alter table "weekly_delivery" add constraint "weekly_delivery_subscription_id_foreign" foreign key ("subscription_id") references "weekly_subscription" ("id") on update cascade;`
    )
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "weekly_delivery" cascade;`)
    this.addSql(`drop table if exists "weekly_subscription" cascade;`)
    this.addSql(`drop table if exists "weekly_plan" cascade;`)
  }
}
