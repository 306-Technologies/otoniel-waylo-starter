import { MedusaError } from "@medusajs/framework/utils"
import type { CompanyErrorCode, CompanyPermission } from "@waylo-commerce/types"

// Company rule failures carry a stable `code` (CompanyErrorCode in the spec).
// Medusa keeps custom codes on 400 and 403 only, so use those types.
function companyError(
  type:
    | typeof MedusaError.Types.NOT_ALLOWED
    | typeof MedusaError.Types.FORBIDDEN
    | typeof MedusaError.Types.INVALID_DATA,
  message: string,
  code: CompanyErrorCode,
) {
  return new MedusaError(type, message, code)
}

export function companyNotFoundError() {
  return new MedusaError(
    MedusaError.Types.NOT_FOUND,
    "You don't belong to a company.",
  )
}

export function permissionDeniedError(permission: CompanyPermission | "any") {
  return companyError(
    MedusaError.Types.FORBIDDEN,
    permission === "any"
      ? "Your company membership is not active."
      : `Your role does not have the ${permission} permission.`,
    "permission_denied",
  )
}

export function companyNotActiveError() {
  return companyError(
    MedusaError.Types.NOT_ALLOWED,
    "Your company is not active, so it can't be changed or check out.",
    "company_not_active",
  )
}

export function notSalesRepError() {
  return companyError(
    MedusaError.Types.FORBIDDEN,
    "You aren't a sales rep for this company.",
    "not_sales_rep"
  )
}

export function notAnEmployeeError() {
  return companyError(
    MedusaError.Types.INVALID_DATA,
    "This customer isn't an active employee of the company.",
    "not_an_employee"
  )
}

export function customerEmailRequiredError() {
  return companyError(
    MedusaError.Types.INVALID_DATA,
    "This buyer has no email address, so an order can't be started for them.",
    "customer_email_required"
  )
}

export function invalidStatusTransitionError(from: string, to: string) {
  return companyError(
    MedusaError.Types.NOT_ALLOWED,
    `A company can't go from ${from} to ${to}.`,
    "invalid_status_transition"
  )
}

const RULE_ERRORS = {
  owner_required: {
    type: MedusaError.Types.FORBIDDEN,
    message: "Only an owner can give or take the owner role, or remove an owner.",
  },
  last_owner: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "A company must keep at least one active owner.",
  },
  self_modification: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "You can't change your own role or remove yourself.",
  },
  already_in_company: {
    type: MedusaError.Types.NOT_ALLOWED,
    message: "This customer already belongs to a company.",
  },
  customer_required: {
    type: MedusaError.Types.INVALID_DATA,
    message: "Signing up with a registration token needs the customer's details.",
  },
  customer_not_allowed: {
    type: MedusaError.Types.INVALID_DATA,
    message: "You're already signed in, so don't send customer details.",
  },
} as const

export type EmployeeRuleErrorCode = keyof typeof RULE_ERRORS

export function employeeRuleError(code: EmployeeRuleErrorCode) {
  const { type, message } = RULE_ERRORS[code]
  return companyError(type, message, code)
}

export function spendingLimitError(
  code: "spending_limit_exceeded" | "spending_limit_currency_mismatch",
  { remaining, currency_code }: { remaining: number | null; currency_code: string }
) {
  const currency = currency_code.toUpperCase()

  return companyError(
    MedusaError.Types.NOT_ALLOWED,
    code === "spending_limit_exceeded"
      ? `This order exceeds your spending limit. You have ${remaining ?? 0} ${currency} left this period.`
      : `You don't have a spending limit in ${currency}, so you can't check out in it.`,
    code
  )
}

export function netTermsRequiredError() {
  return companyError(
    MedusaError.Types.NOT_ALLOWED,
    "Pay by invoice needs your company to have active net terms.",
    "net_terms_required"
  )
}

export function netTermsError(
  code: "net_terms_overdue" | "credit_limit_exceeded"
) {
  return companyError(
    MedusaError.Types.NOT_ALLOWED,
    code === "net_terms_overdue"
      ? "Your company has an overdue invoice. Pay it before placing another order by invoice."
      : "This order is over your company's credit limit, so it can't be paid by invoice.",
    code
  )
}

export function paymentMethodNotAllowedError() {
  return new MedusaError(
    MedusaError.Types.NOT_ALLOWED,
    "This payment method isn't available."
  )
}

export function netTermsOpenInvoicesError() {
  return companyError(
    MedusaError.Types.NOT_ALLOWED,
    "This company still owes money on invoices. Collect them before removing net terms or changing their currency.",
    "net_terms_open_invoices"
  )
}
