// The 500g minimum is a storefront rule; the backend accepts any whole unit.
export const WEIGHT_STEP_G = 100
export const MIN_ITEM_WEIGHT_G = 500
export const MIN_ITEM_UNITS = MIN_ITEM_WEIGHT_G / WEIGHT_STEP_G

/** Nearest 100g step, never below the minimum. */
export const toSafeWeight = (value: number) => {
  const parsed = Number(value)

  if (!Number.isFinite(parsed)) {
    return MIN_ITEM_WEIGHT_G
  }

  return Math.max(
    MIN_ITEM_WEIGHT_G,
    Math.round(parsed / WEIGHT_STEP_G) * WEIGHT_STEP_G
  )
}

/** Cart quantity (100g units) for a selected weight in grams. */
export const toWeightUnits = (weightG: number) =>
  toSafeWeight(Number(weightG) || MIN_ITEM_WEIGHT_G) / WEIGHT_STEP_G
