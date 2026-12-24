import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { pickVariantPrice } from "../modules/bundle/utils/pricing"
import {
  assertValidUnits,
  GRAMS_PER_UNIT,
  type BundleItemSnapshot,
  type Nutrition,
} from "../modules/weekly-subscription/utils/items"

export type RequestedItem = { variant_id: string; quantity: number }

const invalid = (message: string): never => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

const toNutrition = (value: unknown): Nutrition | undefined => {
  if (!value || typeof value !== "object") {
    return undefined
  }

  const source = value as Record<string, unknown>
  const read = (key: string) => Number(source[key]) || 0

  return {
    calories: read("calories"),
    protein: read("protein"),
    carbs: read("carbs"),
    fat: read("fat"),
  }
}

/** Reads a requested item list from an untrusted body. */
export const parseRequestedItems = (value: unknown): RequestedItem[] => {
  if (!Array.isArray(value) || value.length > 100) {
    return invalid("items must be a list of up to 100 entries")
  }

  return value.map((item) => {
    const variantId = (item as RequestedItem | null)?.variant_id

    if (typeof variantId !== "string" || !variantId) {
      invalid("each item needs a variant_id")
    }

    return {
      variant_id: variantId as string,
      quantity: assertValidUnits((item as RequestedItem).quantity),
    }
  })
}

/** Copies titles, current per-100g prices and nutrition for the items. */
export const snapshotItems = async (
  container: any,
  requested: RequestedItem[],
  currencyCode: string
): Promise<BundleItemSnapshot[]> => {
  if (!requested.length) {
    return []
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product_variant",
    fields: [
      "id",
      "title",
      "product.id",
      "product.title",
      "product.status",
      "product.metadata",
      "price_set.prices.amount",
      "price_set.prices.currency_code",
      "price_set.prices.price_list_id",
    ],
    filters: { id: requested.map((item) => item.variant_id) },
  })
  const variants = new Map<string, any>(
    (data || []).map((variant: any) => [variant.id, variant])
  )

  return requested.map(({ variant_id, quantity }) => {
    const variant = variants.get(variant_id)

    if (!variant?.product || variant.product.status !== "published") {
      invalid(`Product variant ${variant_id} is not available`)
    }

    const unitPrice = pickVariantPrice(
      variant.price_set?.prices?.filter(
        (price: any) => price?.currency_code === currencyCode
      ),
      currencyCode
    )

    if (!(unitPrice > 0)) {
      invalid(`Product variant ${variant_id} has no ${currencyCode} price`)
    }

    return {
      product_id: variant.product.id,
      variant_id,
      title: variant.product.title,
      quantity,
      unit_price: unitPrice,
      nutrition_per_100g: toNutrition(
        variant.product.metadata?.nutrition_per_100g
      ),
    }
  })
}

/** Curated bundle items store grams; convert them the way the cart does. */
export const bundleToRequestedItems = (
  items: { variant_id: string; quantity?: number; weight?: number }[]
): RequestedItem[] =>
  items.map((item) => {
    const count = Math.max(1, Math.round(Number(item.quantity) || 1))
    const weight = Math.max(0, Number(item.weight) || 0)
    const units =
      weight > 0 ? Math.max(1, Math.round(weight / GRAMS_PER_UNIT)) : 1

    return { variant_id: item.variant_id, quantity: units * count }
  })
