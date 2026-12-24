import { model } from "@medusajs/framework/utils"
import { WeeklySubscription } from "./weekly-subscription"

export const WeeklyPlan = model
  .define("weekly_plan", {
    id: model.id({ prefix: "wplan" }).primaryKey(),
    title: model.text(),
    price_amount: model.bigNumber(),
    duration_weeks: model.number(),
    discount_percentage: model.number().default(0),
    free_delivery: model.boolean().default(false),
    benefits_text: model.text().nullable(),
    rank: model.number().default(0),
    is_active: model.boolean().default(true),
    subscriptions: model.hasMany(() => WeeklySubscription, {
      mappedBy: "plan",
    }),
  })
  .checks([
    {
      name: "weekly_plan_duration_weeks_check",
      expression: (columns) => `${columns.duration_weeks} >= 1`,
    },
    {
      name: "weekly_plan_discount_percentage_check",
      expression: (columns) =>
        `${columns.discount_percentage} >= 0 and ${columns.discount_percentage} <= 99`,
    },
  ])
