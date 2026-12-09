import type { BigNumberValue, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"
import { getCompanyMembership } from "../membership/get-company-membership"
import { netTermsDueAt } from "./due-date"
import { getCompanyNetTerms } from "./get-company-net-terms"
import { PAY_BY_INVOICE_PROVIDER_ID } from "./pay-by-invoice"

type OrderRow = {
  id: string
  created_at: string | Date
  currency_code: string
  total: BigNumberValue
  customer_id?: string | null
  company?: { id: string } | null
  cart?: { company?: { id: string } | null } | null
  payment_collections?:
    | ({ payments?: ({ provider_id: string } | null)[] | null } | null)[]
    | null
}

export type NetTermsOrderPlan = {
  order_id: string
  company_id: string
  terms_days: number
  due_at: Date
  total: number
  currency_code: string
} | null

export type NetTermsOrderPlanResult = {
  plan: NetTermsOrderPlan
  // Paid by invoice and not recorded, but no company to record it against.
  company_missing: boolean
}

// What to record for an order paid by invoice: its company and the due date
// from the company's terms now. Null when the order isn't paid by invoice,
// has no company, or is already recorded. Terms removed since checkout give
// 0 days: the order is still owed, so it is due at once rather than dropped.
export async function planNetTermsOrder(
  container: MedusaContainer,
  orderId: string
): Promise<NetTermsOrderPlanResult> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "created_at",
      "currency_code",
      "total",
      "customer_id",
      "company.id",
      "cart.company.id",
      "payment_collections.payments.provider_id",
    ],
    filters: { id: orderId },
  })
  const [order]: (OrderRow | undefined)[] = data

  const paidByInvoice = (order?.payment_collections ?? []).some((collection) =>
    (collection?.payments ?? []).some(
      (payment) => payment?.provider_id === PAY_BY_INVOICE_PROVIDER_ID
    )
  )
  if (!order || !paidByInvoice) {
    return { plan: null, company_missing: false }
  }

  const [existing] = await companies.listNetTermsOrders(
    { order_id: order.id },
    { select: ["id"], take: 1 }
  )
  if (existing) {
    return { plan: null, company_missing: false }
  }

  const companyId =
    order.company?.id ??
    order.cart?.company?.id ??
    (order.customer_id
      ? (await getCompanyMembership(container, order.customer_id))?.company_id
      : null)
  if (!companyId) {
    return { plan: null, company_missing: true }
  }

  const credit = await getCompanyNetTerms(container, companyId)
  const termsDays = credit?.terms_days ?? 0

  const plan: NetTermsOrderPlan = {
    order_id: order.id,
    company_id: companyId,
    terms_days: termsDays,
    due_at: netTermsDueAt(new Date(order.created_at), termsDays),
    total: MathBN.convert(order.total).toNumber(),
    currency_code: order.currency_code,
  }
  return { plan, company_missing: false }
}
