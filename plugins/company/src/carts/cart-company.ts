import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// The company a cart is linked to, and its customer. Read through the
// company-cart link (links/company-cart.ts).
export async function getCartCompany(
  container: MedusaContainer,
  cartId: string
): Promise<{ customer_id: string | null; company_id: string | null }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const {
    data: [cart],
  } = await query.graph({
    entity: "cart",
    fields: ["id", "customer_id", "company.id"],
    filters: { id: cartId },
  })
  const row: {
    customer_id?: string | null
    company?: { id: string } | null
  } = cart ?? {}

  return {
    customer_id: row.customer_id ?? null,
    company_id: row.company?.id ?? null,
  }
}
