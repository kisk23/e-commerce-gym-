"use server"

import { sdk } from "@lib/config"
import { normalizePhoneToE164 } from "@lib/util/phone"
import {
  WeeklyPlan,
  WeeklyQuote,
  WeeklySubscription,
} from "@lib/types/weekly-subscription"
import { revalidateTag } from "next/cache"
import { getAuthHeaders, getCacheTag } from "./cookies"

export const listWeeklyPlans = async (): Promise<WeeklyPlan[]> =>
  sdk.client
    .fetch<{ plans: WeeklyPlan[] }>("/store/weekly-plans", {
      method: "GET",
      cache: "no-store",
    })
    .then(({ plans }) => plans)
    .catch(() => [])

export const listMyWeeklySubscriptions = async (): Promise<
  WeeklySubscription[]
> =>
  sdk.client
    .fetch<{ subscriptions: WeeklySubscription[] }>("/store/subscriptions", {
      method: "GET",
      headers: await getAuthHeaders(),
      cache: "no-store",
    })
    .then(({ subscriptions }) => subscriptions)

// Server actions hide thrown messages in production, so errors are returned.
type Result<T> = { ok: true; data: T } | { ok: false; error: string }

const toError = (error: unknown): { ok: false; error: string } => ({
  ok: false,
  error:
    (error as { message?: string })?.message ||
    "Something went wrong. Please try again.",
})

export const saveCustomerPhone = async (
  phone: string
): Promise<Result<string>> => {
  const normalized = normalizePhoneToE164(phone)

  if (!normalized) {
    return { ok: false, error: "Enter a valid phone number, e.g. 050 123 4567." }
  }

  try {
    await sdk.store.customer.update(
      { phone: normalized },
      {},
      await getAuthHeaders()
    )
    revalidateTag(await getCacheTag("customers"))

    return { ok: true, data: normalized }
  } catch (error) {
    return toError(error)
  }
}

export const createWeeklyCheckout = async (input: {
  plan_id: string
  bundle_id?: string
  items?: { variant_id: string; quantity: number }[]
  delivery_day: string
  address: Record<string, string>
}): Promise<Result<WeeklyQuote>> => {
  try {
    const data = await sdk.client.fetch<WeeklyQuote>("/store/subscriptions", {
      method: "POST",
      headers: await getAuthHeaders(),
      body: input,
      cache: "no-store",
    })

    return { ok: true, data }
  } catch (error) {
    return toError(error)
  }
}
