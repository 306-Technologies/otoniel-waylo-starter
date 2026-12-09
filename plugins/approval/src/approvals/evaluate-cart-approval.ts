import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import {
  evaluateSpending,
  getEmployeeSpending,
  type SpendingBreach,
} from "@waylo-commerce/company/spending"
import type {
  ApprovalReason,
  CompanyMembership,
  CompanySettingsOverride,
  EmployeeSpending,
} from "@waylo-commerce/types"
import { APPROVAL_MODULE } from "../modules/approval"
import type ApprovalModuleService from "../modules/approval/service"
import {
  approvalReasons,
  resolveApprovalSettings,
  type ApprovalSettings,
} from "./approval-policy"
import {
  cartSnapshotHash,
  snapshotCartFields,
  type SnapshotCart,
} from "./cart-snapshot"

export type ApprovalCart = SnapshotCart & {
  completed_at: Date | string | null
  company: { id: string } | null
}

export async function loadApprovalCart(
  container: MedusaContainer,
  cartId: string
): Promise<ApprovalCart | null> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: [...snapshotCartFields, "completed_at", "company.id"],
    filters: { id: cartId },
  })
  const [cart]: (ApprovalCart | undefined)[] = data

  return cart ?? null
}

export async function getApprovalSettings(
  container: MedusaContainer,
  companyId: string
): Promise<ApprovalSettings> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const [tenant, { data }] = await Promise.all([
    getB2BSettings(container),
    query.graph({
      entity: "company",
      fields: ["id", "settings_override"],
      filters: { id: companyId },
    }),
  ])
  const [company]: ({ settings_override: CompanySettingsOverride | null } | undefined)[] =
    data

  return resolveApprovalSettings(tenant, company?.settings_override ?? null)
}

// The newest request for a cart, any status.
export async function getLatestApprovalRequest(
  container: MedusaContainer,
  cartId: string
) {
  const approvals = container.resolve<ApprovalModuleService>(APPROVAL_MODULE)
  const [request] = await approvals.listApprovalRequests(
    { cart_id: cartId },
    { order: { created_at: "DESC" }, take: 1 }
  )

  return request ?? null
}

export type CartApprovalEvaluation = {
  cart: ApprovalCart
  snapshot_hash: string
  cart_total: number
  settings: ApprovalSettings
  reasons: ApprovalReason[]
  spending: EmployeeSpending
  spending_breach: SpendingBreach | null
}

// The approval policy for one company buyer's cart: which policies apply,
// the buyer's spending, and the hash an approval must match.
export async function evaluateCartApproval(
  container: MedusaContainer,
  cart: ApprovalCart,
  membership: CompanyMembership,
  customerId: string
): Promise<CartApprovalEvaluation> {
  const cartTotal = MathBN.convert(cart.total ?? 0).toNumber()
  const [settings, { spending, ...rules }] = await Promise.all([
    getApprovalSettings(container, membership.company_id),
    getEmployeeSpending(container, {
      company_id: membership.company_id,
      employee_id: membership.employee_id,
      customer_id: customerId,
      currency_code: cart.currency_code,
    }),
  ])
  const spendingBreach = evaluateSpending({
    limit: spending.limit,
    spent: spending.spent,
    cart_total: cartTotal,
    ...rules,
  })

  return {
    cart,
    snapshot_hash: cartSnapshotHash(cart),
    cart_total: cartTotal,
    settings,
    spending,
    spending_breach: spendingBreach,
    reasons: approvalReasons({
      settings,
      cart_total: cartTotal,
      currency_code: cart.currency_code,
      spending_limit_exceeded: spendingBreach === "spending_limit_exceeded",
      over_limit_action: spending.over_limit_action,
    }),
  }
}
