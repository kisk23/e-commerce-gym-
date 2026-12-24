import { model } from "@medusajs/framework/utils"
import { CHECKOUT_STATUSES } from "../constants"

/**
 * A priced, unpaid purchase. The subscription is only created from it once the
 * order for its cart is placed.
 */
export const WeeklyCheckout = model
  .define("weekly_checkout", {
    id: model.id({ prefix: "wchk" }).primaryKey(),
    customer_id: model.text().index(),
    cart_id: model.text(),
    idempotency_key: model.text(),
    status: model.enum([...CHECKOUT_STATUSES]).default("open"),
    // WeeklyQuote, kept server-side so the customer cannot edit it.
    quote: model.json(),
  })
  .indexes([
    {
      name: "IDX_weekly_checkout_cart_unique",
      on: ["cart_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
    {
      name: "IDX_weekly_checkout_open_key_unique",
      on: ["idempotency_key"],
      unique: true,
      where: "status = 'open' AND deleted_at IS NULL",
    },
  ])
