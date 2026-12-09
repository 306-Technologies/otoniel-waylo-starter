import type { InferTypeOf, MedusaContainer } from "@medusajs/framework/types"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../modules/company"
import type { NetTermsOrder } from "../../modules/company/models"
import type CompanyModuleService from "../../modules/company/service"

export type NetTermsOrderResponse = AdminApiComponents["schemas"]["NetTermsOrder"]

type NetTermsOrderRecord = Pick<
  InferTypeOf<typeof NetTermsOrder>,
  "order_id" | "company_id" | "terms_days" | "due_at" | "settled_at"
>

const netTermsOrderFields = [
  "order_id",
  "company_id",
  "terms_days",
  "due_at",
  "settled_at",
] satisfies (keyof NetTermsOrderRecord)[]

export function toNetTermsOrder(row: NetTermsOrderRecord): NetTermsOrderResponse {
  return {
    order_id: row.order_id,
    company_id: row.company_id,
    terms_days: row.terms_days,
    due_at: new Date(row.due_at).toISOString(),
    settled_at: row.settled_at ? new Date(row.settled_at).toISOString() : null,
  }
}

export async function readNetTermsOrder(
  container: MedusaContainer,
  orderId: string,
): Promise<NetTermsOrderResponse | null> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const [row] = await companies.listNetTermsOrders({ order_id: orderId }, { select: netTermsOrderFields, take: 1 })

  return row ? toNetTermsOrder(row) : null
}
