import { MedusaError } from "@medusajs/framework/utils"

const invalid = (message: string): never => {
  throw new MedusaError(MedusaError.Types.INVALID_DATA, message)
}

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : ""

const integer = (value: unknown, name: string, min: number, max: number) => {
  if (
    !Number.isSafeInteger(value) ||
    (value as number) < min ||
    (value as number) > max
  ) {
    invalid(`${name} must be a whole number from ${min} to ${max}`)
  }

  return value as number
}

const boolean = (value: unknown, name: string) => {
  if (typeof value !== "boolean") {
    invalid(`${name} must be true or false`)
  }

  return value as boolean
}

/** Validates only the fields that were sent, so it serves create and update. */
export const parsePlanInput = (body: Record<string, unknown>) => {
  const data: {
    title?: string
    price_amount?: number
    duration_weeks?: number
    discount_percentage?: number
    free_delivery?: boolean
    benefits_text?: string | null
    rank?: number
    is_active?: boolean
  } = {}

  if (body.title !== undefined) {
    data.title = text(body.title) || invalid("title is required")
  }

  if (body.price_amount !== undefined) {
    const price = body.price_amount

    if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
      invalid("price_amount must be a number, 0 or more")
    }

    data.price_amount = price as number
  }

  if (body.duration_weeks !== undefined) {
    data.duration_weeks = integer(body.duration_weeks, "duration_weeks", 1, 104)
  }

  if (body.discount_percentage !== undefined) {
    data.discount_percentage = integer(
      body.discount_percentage,
      "discount_percentage",
      0,
      99
    )
  }

  if (body.free_delivery !== undefined) {
    data.free_delivery = boolean(body.free_delivery, "free_delivery")
  }

  if (body.benefits_text !== undefined) {
    data.benefits_text = text(body.benefits_text) || null
  }

  if (body.rank !== undefined) {
    data.rank = integer(body.rank, "rank", 0, 1000)
  }

  if (body.is_active !== undefined) {
    data.is_active = boolean(body.is_active, "is_active")
  }

  return data
}
