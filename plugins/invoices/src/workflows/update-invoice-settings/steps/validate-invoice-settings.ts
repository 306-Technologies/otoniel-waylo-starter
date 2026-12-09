import type { IFileModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getHighestInvoiceNumber } from "../../../invoices/invoice-settings"
import { logoMimeType } from "../../../invoices/logo"
import { assertNextNumberAvailable } from "../../../invoices/numbering"
import { INVOICE_MODULE } from "../../../modules/invoice"
import type InvoiceModuleService from "../../../modules/invoice/service"
import type { AdminUpdateInvoiceSettings } from "../../../schemas/invoice-settings"

export const validateInvoiceSettingsStep = createStep(
  "validate-invoice-settings",
  async (input: AdminUpdateInvoiceSettings, { container }) => {
    if (input.next_number !== undefined) {
      const invoices = container.resolve<InvoiceModuleService>(INVOICE_MODULE)
      assertNextNumberAvailable(input.next_number, await getHighestInvoiceNumber(invoices))
    }
    if (input.logo_file_id) {
      const files = container.resolve<IFileModuleService>(Modules.FILE)
      const content = await files.getAsBuffer(input.logo_file_id).catch(() => null)
      if (!content || !logoMimeType(content)) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "The logo must be an uploaded PNG or JPEG file")
      }
    }
    return new StepResponse(input)
  }
)
