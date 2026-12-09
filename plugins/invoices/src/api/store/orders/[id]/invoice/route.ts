import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { assertInvoiceVisible } from "../../../../../invoices/assert-invoice-visible"
import { findOrderInvoice, type Invoice } from "../../../../projections/invoice"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ invoice: Invoice | null }>) {
  await assertInvoiceVisible(req.scope, req.params.id, req.auth_context.actor_id)
  const found = await findOrderInvoice(req.scope, req.params.id)
  res.status(200).json({ invoice: found?.invoice ?? null })
}
