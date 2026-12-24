/** Old monthly plans are hidden unless this is set to "true". Server only. */
export const legacySubscriptionsEnabled = () =>
  process.env.SUBSCRIPTIONS_LEGACY_ENABLED === "true"
