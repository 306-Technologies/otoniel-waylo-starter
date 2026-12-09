import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { assertInvoiceVisible } from "../../../../../../invoices/assert-invoice-visible"
import { readInvoicePdf } from "../../../../../projections/invoice"
import { sendPdf } from "../../../../../responses/send-pdf"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  await assertInvoiceVisible(req.scope, req.params.id, req.auth_context.actor_id)
  sendPdf(res, await readInvoicePdf(req.scope, req.params.id))
}
