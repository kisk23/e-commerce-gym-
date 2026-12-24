import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import type { ICustomerModuleService } from "@medusajs/types"
import {
  setCustomerDateOfBirth,
  withdrawDateOfBirthConsent,
} from "../../../../../utils/customer-date-of-birth"

type DateOfBirthBody = {
  date_of_birth?: unknown
  consent?: unknown
}

export async function POST(
  req: AuthenticatedMedusaRequest<DateOfBirthBody>,
  res: MedusaResponse
) {
  const customers: ICustomerModuleService = req.scope.resolve(Modules.CUSTOMER)
  const customer = await setCustomerDateOfBirth(
    customers,
    req.auth_context.actor_id,
    {
      date_of_birth: req.body?.date_of_birth,
      consent: req.body?.consent,
    }
  )

  res.status(200).json({
    date_of_birth: customer.metadata?.date_of_birth,
    date_of_birth_consent_at: customer.metadata?.date_of_birth_consent_at,
  })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse
) {
  const customers: ICustomerModuleService = req.scope.resolve(Modules.CUSTOMER)

  await withdrawDateOfBirthConsent(customers, req.auth_context.actor_id)

  res.status(200).json({ date_of_birth: null, date_of_birth_consent_at: null })
}
