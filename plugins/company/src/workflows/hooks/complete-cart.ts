import { MathBN } from "@medusajs/framework/utils"
import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import {
  getCartItemsChecks,
  getCheckoutChecks,
  spendingApprovalIsHandled,
} from "../../cart-checks"
import { getCartCompany } from "../../carts/cart-company"
import { getCompanyBalance } from "../../credit/get-company-balance"
import { getCompanyNetTerms } from "../../credit/get-company-net-terms"
import { evaluateNetTerms } from "../../credit/net-terms-balance"
import {
  canPayByInvoice,
  paysByInvoice,
  paysWith,
  SYSTEM_PROVIDER_ID,
  systemProviderAllowed,
} from "../../credit/pay-by-invoice"
import {
  netTermsError,
  netTermsRequiredError,
  paymentMethodNotAllowedError,
  permissionDeniedError,
  spendingLimitError,
} from "../../errors"
import { assertCompanyPermission } from "../../membership/assert-company-permission"
import { getCompanyMembership } from "../../membership/get-company-membership"
import { evaluateSpending } from "../../spending/evaluate-spending"
import { getEmployeeSpending } from "../../spending/get-employee-spending"

// Cart item checks other plugins register (quantity rules) run first, for every
// cart. Then the checkout rules for company buyers: an active employee of the
// cart's company (or, for an unlinked cart, of their own company) with `shop`,
// in an active company, with active net terms to pay by invoice (no overdue
// invoice and within the company's credit limit), within their spending limit
// (ADR 0004), then the checks other plugins register (approvals).
// Customers without a company check out as usual, but not by invoice.
// Medusa's test provider only works in development and tests.
completeCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  if (
    paysWith(cart, SYSTEM_PROVIDER_ID) &&
    !systemProviderAllowed(process.env.NODE_ENV)
  ) {
    throw paymentMethodNotAllowedError()
  }

  if (!cart.completed_at) {
    for (const check of getCartItemsChecks()) {
      await check(container, { cart_id: cart.id, change: { action: "complete" } })
    }
  }

  const { customer_id, company_id } = await getCartCompany(container, cart.id)
  const membership = customer_id
    ? await getCompanyMembership(container, customer_id)
    : null
  const byInvoice = paysByInvoice(cart)

  if (!company_id && !membership) {
    if (byInvoice) {
      throw netTermsRequiredError()
    }
    return
  }

  if (company_id && membership?.company_id !== company_id) {
    throw permissionDeniedError("shop")
  }

  const member = assertCompanyPermission(membership, {
    permission: "shop",
    requireActiveCompany: true,
  })

  const credit = byInvoice
    ? await getCompanyNetTerms(container, member.company_id)
    : null
  if (byInvoice && !canPayByInvoice(credit)) {
    throw netTermsRequiredError()
  }

  // A retried completion already has its order, which would count twice.
  if (cart.completed_at || !customer_id) {
    return
  }

  const total = MathBN.convert(cart.total ?? 0).toNumber()

  if (credit) {
    const balance = await getCompanyBalance(container, member.company_id, credit)
    const creditBreach = evaluateNetTerms(balance, {
      total,
      currency_code: cart.currency_code,
    })
    if (creditBreach) {
      throw netTermsError(creditBreach)
    }
  }

  const { spending, ...rules } = await getEmployeeSpending(container, {
    company_id: member.company_id,
    employee_id: member.employee_id,
    customer_id,
    currency_code: cart.currency_code,
  })
  const breach = evaluateSpending({
    limit: spending.limit,
    spent: spending.spent,
    cart_total: total,
    ...rules,
  })
  const sentToApproval =
    breach === "spending_limit_exceeded" &&
    spending.over_limit_action === "require_approval" &&
    spendingApprovalIsHandled()

  if (breach && !sentToApproval) {
    throw spendingLimitError(breach, spending)
  }

  for (const check of getCheckoutChecks()) {
    await check(container, {
      cart: { id: cart.id, currency_code: cart.currency_code, total },
      customer_id,
      membership: member,
      spending_breach: breach,
      over_limit_action: spending.over_limit_action,
    })
  }
})
