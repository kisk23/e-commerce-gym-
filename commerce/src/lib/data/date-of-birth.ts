"use server"

import { sdk } from "@lib/config"
import { revalidateTag } from "next/cache"
import { getAuthHeaders, getCacheTag } from "./cookies"

const PATH = "/store/customers/me/date-of-birth"

const run = async (
  method: "POST" | "DELETE",
  body?: { date_of_birth: string; consent: true }
) => {
  try {
    await sdk.client.fetch(PATH, {
      method,
      body,
      headers: await getAuthHeaders(),
      cache: "no-store",
    })
    revalidateTag(await getCacheTag("customers"))

    return { ok: true as const }
  } catch {
    // Never echo the request: it holds personal data.
    return {
      ok: false as const,
      error: "Your date of birth could not be saved. Check the date.",
    }
  }
}

export const saveDateOfBirth = async (date: string) =>
  run("POST", { date_of_birth: date, consent: true })

export const withdrawDateOfBirth = async () => run("DELETE")
