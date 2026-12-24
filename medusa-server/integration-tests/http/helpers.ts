import { Modules } from "@medusajs/framework/utils"
import { EMAIL_VERIFICATION_MODULE } from "../../src/modules/email-verification"

export const createPublishableHeaders = async (container: any) => {
  const salesChannel = await container
    .resolve(Modules.SALES_CHANNEL)
    .createSalesChannels({ name: "Test channel" })
  const apiKey = await container.resolve(Modules.API_KEY).createApiKeys({
    title: "Test key",
    type: "publishable",
    created_by: "test",
  })

  await container.resolve("link").create({
    [Modules.API_KEY]: { publishable_key_id: apiKey.id },
    [Modules.SALES_CHANNEL]: { sales_channel_id: salesChannel.id },
  })

  return { salesChannel, headers: { "x-publishable-api-key": apiKey.token } }
}

/** Registers a customer with a verified email and returns auth headers. */
export const createCustomer = async (
  api: any,
  container: any,
  publishable: Record<string, string>,
  { email, phone }: { email: string; phone?: string }
) => {
  const password = "test-password-123"
  const register = await api.post("/auth/customer/emailpass/register", {
    email,
    password,
  })
  const created = await api.post(
    "/store/customers",
    { email, ...(phone ? { phone } : {}) },
    {
      headers: {
        ...publishable,
        authorization: `Bearer ${register.data.token}`,
      },
    }
  )
  const login = await api.post("/auth/customer/emailpass", { email, password })
  const id = created.data.customer.id as string
  const verification = container.resolve(EMAIL_VERIFICATION_MODULE)

  // The signup hook runs inside the request above; mark its record verified.
  for (const record of await verification.listEmailVerifications({
    customer_id: id,
  })) {
    await verification.updateEmailVerifications({
      id: record.id,
      status: "verified",
    })
  }

  return {
    id,
    headers: {
      ...publishable,
      authorization: `Bearer ${login.data.token}`,
    },
  }
}
