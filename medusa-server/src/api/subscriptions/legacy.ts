import { MedusaError } from "@medusajs/framework/utils"

/**
 * New monthly purchases are stopped by default. Members who already paid keep
 * their benefits until they end.
 */
export const assertLegacyPurchasesEnabled = () => {
  if (process.env.SUBSCRIPTIONS_LEGACY_ENABLED !== "true") {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "Monthly plans are no longer sold. Choose a weekly plan instead."
    )
  }
}
