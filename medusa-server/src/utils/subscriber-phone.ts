import { MedusaError } from "@medusajs/framework/utils"
import type { ICustomerModuleService } from "@medusajs/types"
import { normalizePhoneToE164 } from "./phone"

/**
 * Call before creating a weekly subscription. Throws when the customer has no
 * valid phone, and saves customer.phone in E.164 form when it differs.
 */
export const ensureSubscriberPhone = async (
  customerService: Pick<
    ICustomerModuleService,
    "retrieveCustomer" | "updateCustomers"
  >,
  customerId: string
): Promise<string> => {
  const customer = await customerService.retrieveCustomer(customerId)
  const phone = normalizePhoneToE164(customer.phone)

  if (!phone) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "A valid phone number is required to subscribe"
    )
  }

  if (phone !== customer.phone) {
    await customerService.updateCustomers(customerId, { phone })
  }

  return phone
}
