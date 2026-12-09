import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpdateInvoiceSettings } from "../../../schemas/invoice-settings"
import { updateInvoiceSettingsWorkflow } from "../../../workflows/update-invoice-settings"
import { type InvoiceSettings, retrieveInvoiceSettings } from "../../projections/invoice"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ invoice_settings: InvoiceSettings }>
) {
  res.status(200).json({ invoice_settings: await retrieveInvoiceSettings(req.scope) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateInvoiceSettings>,
  res: MedusaResponse<{ invoice_settings: InvoiceSettings }>
) {
  await updateInvoiceSettingsWorkflow(req.scope).run({ input: req.validatedBody })
  res.status(200).json({ invoice_settings: await retrieveInvoiceSettings(req.scope) })
}
