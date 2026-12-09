import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { issueOrderInvoiceWorkflow } from "../../../../../workflows/issue-order-invoice"
import { assertOrderExists, findOrderInvoice, type Invoice } from "../../../../projections/invoice"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ invoice: Invoice | null }>) {
  await assertOrderExists(req.scope, req.params.id)
  const found = await findOrderInvoice(req.scope, req.params.id)
  res.status(200).json({ invoice: found?.invoice ?? null })
}

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ invoice: Invoice }>) {
  const { result } = await issueOrderInvoiceWorkflow(req.scope).run({
    input: { order_id: req.params.id, mode: "generate" },
  })
  const found = await findOrderInvoice(req.scope, req.params.id)
  if (!found) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Order with id ${req.params.id} has no invoice`)
  }
  res.status(result.action === "create" ? 201 : 200).json({ invoice: found.invoice })
}
