import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import { canSeeOrderInvoice } from "./invoice-visibility"

type OrderOwnerRow = {
  id: string
  customer_id: string | null
  company?: { id: string } | null
}

// The buyer-side gate for invoice reads. An order the customer may not see is a 404,
// the same as one that doesn't exist.
export async function assertInvoiceVisible(
  container: MedusaContainer,
  orderId: string,
  customerId: string
): Promise<void> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "customer_id", "company.id"],
    filters: { id: orderId },
  })
  const [order]: OrderOwnerRow[] = data
  const owner = order && { customer_id: order.customer_id, company_id: order.company?.id ?? null }
  const visible =
    owner !== undefined &&
    (owner.customer_id === customerId ||
      canSeeOrderInvoice(owner, customerId, await getCompanyMembership(container, customerId)))

  if (!visible) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Order with id ${orderId} was not found`)
  }
}
