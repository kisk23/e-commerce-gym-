import { MedusaError } from "@medusajs/framework/utils"

export const GRAMS_PER_UNIT = 100

export type Nutrition = {
  calories: number
  protein: number
  carbs: number
  fat: number
}

export type BundleItemSnapshot = {
  product_id: string
  variant_id: string
  title: string
  /** Number of 100g units. */
  quantity: number
  /** Price per 100g in major currency units. */
  unit_price: number
  nutrition_per_100g?: Nutrition
}

const invalid = (message: string): never => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

/**
 * The server only requires a whole number of units >= 1. The 500g minimum is
 * a storefront rule.
 */
export const assertValidUnits = (quantity: unknown): number => {
  if (!Number.isSafeInteger(quantity) || (quantity as number) < 1) {
    invalid("quantity must be a whole number of 100g units, at least 1")
  }

  return quantity as number
}

export const assertValidItems = (
  items: BundleItemSnapshot[]
): BundleItemSnapshot[] => {
  if (!Array.isArray(items) || !items.length) {
    invalid("at least one item is required")
  }

  for (const item of items) {
    if (!item?.product_id || !item.variant_id || !item.title) {
      invalid("each item needs product_id, variant_id and title")
    }

    assertValidUnits(item.quantity)

    if (!Number.isFinite(item.unit_price) || item.unit_price < 0) {
      invalid("unit_price must be a number, 0 or more")
    }
  }

  return items
}

/** Total nutrition: per-100g values multiplied by the number of units. */
export const calculateNutrition = (
  items: Pick<BundleItemSnapshot, "quantity" | "nutrition_per_100g">[]
): Nutrition =>
  items.reduce<Nutrition>(
    (total, { quantity, nutrition_per_100g: per100g }) => ({
      calories: total.calories + (per100g?.calories ?? 0) * quantity,
      protein: total.protein + (per100g?.protein ?? 0) * quantity,
      carbs: total.carbs + (per100g?.carbs ?? 0) * quantity,
      fat: total.fat + (per100g?.fat ?? 0) * quantity,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  )
