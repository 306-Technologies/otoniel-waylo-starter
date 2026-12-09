import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { readInvoicePdf } from "../../../../../projections/invoice"
import { sendPdf } from "../../../../../responses/send-pdf"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse) {
  sendPdf(res, await readInvoicePdf(req.scope, req.params.id))
}
