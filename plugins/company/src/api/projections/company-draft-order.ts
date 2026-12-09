import { MedusaError } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"

export type CompanyDraftOrderResponse =
  AdminApiComponents["schemas"]["CompanyDraftOrder"]

type CompanyDraftOrderRecord = {
  id: string
  company_id: string
  customer_id: string
  sales_rep_id: string
  email: string | null | undefined
  region_id: string | null | undefined
  currency_code: string
  created_at: Date | string
}

export function toCompanyDraftOrder(
  order: CompanyDraftOrderRecord
): CompanyDraftOrderResponse {
  if (!order.email || !order.region_id) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Draft order ${order.id} was created without an email or region`
    )
  }

  return {
    id: order.id,
    company_id: order.company_id,
    customer_id: order.customer_id,
    sales_rep_id: order.sales_rep_id,
    email: order.email,
    region_id: order.region_id,
    currency_code: order.currency_code,
    created_at: new Date(order.created_at).toISOString(),
  }
}
