import { model } from "@medusajs/framework/utils"
import { DELIVERY_STATUSES } from "../constants"
import { WeeklySubscription } from "./weekly-subscription"

export const WeeklyDelivery = model
  .define("weekly_delivery", {
    id: model.id({ prefix: "wdel" }).primaryKey(),
    subscription: model.belongsTo(() => WeeklySubscription, {
      mappedBy: "deliveries",
    }),
    week_number: model.number(),
    // Calendar date, YYYY-MM-DD
    scheduled_date: model.text(),
    status: model.enum([...DELIVERY_STATUSES]).default("scheduled"),
    // { items: BundleItemSnapshot[] }, null when there are no add-ons
    add_ons: model.json().nullable(),
    is_skipped: model.boolean().default(false),
  })
  .indexes([
    {
      name: "IDX_weekly_delivery_subscription_week_unique",
      on: ["subscription_id", "week_number"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])
  .checks([
    {
      name: "weekly_delivery_week_number_check",
      expression: (columns) => `${columns.week_number} >= 1`,
    },
  ])
