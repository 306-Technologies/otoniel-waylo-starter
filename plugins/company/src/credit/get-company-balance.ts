import type { BigNumberValue, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"
import type { CompanyNetTerms } from "./get-company-net-terms"
import {
  summarizeNetTerms,
  type CompanyCreditBalance,
  type NetTermsOrderRow,
} from "./net-terms-balance"

type OrderRow = {
  id: string
  display_id: number
  status: string
  currency_code: string
  total: BigNumberValue
  summary: { pending_difference?: BigNumberValue | null } | null
}

// The company's open balance, worked out from its unsettled net-terms orders
// as they are now. Nothing is stored but each order's due date.
export async function getCompanyBalance(
  container: MedusaContainer,
  companyId: string,
  credit: Pick<CompanyNetTerms, "credit_limit" | "currency_code">,
  now = new Date()
): Promise<CompanyCreditBalance> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const recorded = await companies.listNetTermsOrders(
    { company_id: companyId, settled_at: null },
    { select: ["order_id", "due_at"] }
  )

  return summarizeNetTerms(
    credit,
    await readNetTermsOrders(container, recorded),
    now
  )
}

export async function readNetTermsOrders(
  container: MedusaContainer,
  recorded: { order_id: string; due_at: Date | string }[]
): Promise<NetTermsOrderRow[]> {
  if (!recorded.length) {
    return []
  }
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data } = await query.graph({
    entity: "order",
    fields: [
      "id",
      "display_id",
      "status",
      "currency_code",
      "created_at",
      "total",
      "summary",
    ],
    filters: { id: recorded.map((row) => row.order_id) },
  })
  const orders: (OrderRow & { created_at: string | Date })[] = data
  const byId = new Map(orders.map((order) => [order.id, order]))

  const rows: NetTermsOrderRow[] = recorded.flatMap((row) => {
    const order = byId.get(row.order_id)
    if (!order) {
      return []
    }
    return [
      {
        order_id: order.id,
        display_id: order.display_id,
        status: order.status,
        currency_code: order.currency_code,
        total: order.total,
        pending_difference: order.summary?.pending_difference ?? order.total,
        placed_at: new Date(order.created_at),
        due_at: new Date(row.due_at),
      },
    ]
  })

  return rows
}
