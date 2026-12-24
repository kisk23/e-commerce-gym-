import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import {
  DATE_OF_BIRTH_CONSENT_KEY,
  DATE_OF_BIRTH_KEY,
} from "../../utils/customer-date-of-birth"

const PROTECTED_KEYS = [DATE_OF_BIRTH_KEY, DATE_OF_BIRTH_CONSENT_KEY]

/**
 * Keeps generic customer routes away from the date of birth and its consent
 * time. Only /store/customers/me/date-of-birth may write them.
 */
export const blockProtectedCustomerMetadata = (
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) => {
  const metadata = (req.body as { metadata?: unknown } | undefined)?.metadata
  const touchesProtectedKey =
    !!metadata &&
    typeof metadata === "object" &&
    PROTECTED_KEYS.some((key) =>
      Object.prototype.hasOwnProperty.call(metadata, key)
    )

  if (touchesProtectedKey) {
    return next(
      new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "date_of_birth can only be changed through /store/customers/me/date-of-birth"
      )
    )
  }

  return next()
}
