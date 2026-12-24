// UAE national numbers: mobile 5X + 7 digits, landline area code + 7 digits.
const UAE_NATIONAL = /^(5[024568]\d{7}|[234679]\d{7})$/
const E164_DIGITS = /^[1-9]\d{7,14}$/

/**
 * Returns the number in E.164 form, or null when it is not valid.
 * Numbers without "+" or "00" are read as UAE numbers.
 */
export const normalizePhoneToE164 = (input: unknown): string | null => {
  if (typeof input !== "string") {
    return null
  }

  const value = input.trim()

  if (!/^\+?[\d\s().-]+$/.test(value)) {
    return null
  }

  let digits = value.replace(/\D/g, "")
  let international = value.startsWith("+")

  if (!international && digits.startsWith("00")) {
    digits = digits.slice(2)
    international = true
  } else if (!international && digits.startsWith("971")) {
    international = true
  }

  if (international && !digits.startsWith("971")) {
    return E164_DIGITS.test(digits) ? `+${digits}` : null
  }

  // Drop the country code and the trunk "0", as in "+971 (0) 50 ...".
  const national = (international ? digits.slice(3) : digits).replace(/^0/, "")

  return UAE_NATIONAL.test(national) ? `+971${national}` : null
}
