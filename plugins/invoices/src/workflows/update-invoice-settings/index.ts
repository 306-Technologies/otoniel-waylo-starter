import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { AdminUpdateInvoiceSettings } from "../../schemas/invoice-settings"
import { upsertInvoiceSettingsStep } from "./steps/upsert-invoice-settings"
import { validateInvoiceSettingsStep } from "./steps/validate-invoice-settings"

// The store's one invoice settings row, created on first save. The next number only moves
// past the highest number issued, so a number is never given out twice.
export const updateInvoiceSettingsWorkflow = createWorkflow(
  "update-invoice-settings",
  function (input: AdminUpdateInvoiceSettings) {
    const validated = validateInvoiceSettingsStep(input)
    return new WorkflowResponse(upsertInvoiceSettingsStep(validated))
  }
)
