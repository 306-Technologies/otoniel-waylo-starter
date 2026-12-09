import type { IFileModuleService, Logger } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ExistingInvoice } from "./prepare-order-invoice"

// Last step, and best-effort: the invoice already points at the new PDF, so a file
// left behind is only storage.
export const deleteReplacedInvoiceFileStep = createStep(
  "delete-replaced-invoice-file",
  async (existing: ExistingInvoice | null, { container }) => {
    if (!existing) {
      return new StepResponse({ deleted: false })
    }
    try {
      await container.resolve<IFileModuleService>(Modules.FILE).deleteFiles(existing.file_id)
      return new StepResponse({ deleted: true })
    } catch (error) {
      container
        .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
        .error(
          `[invoices] Couldn't delete replaced file ${existing.file_id} of invoice ${existing.id}`,
          error instanceof Error ? error : undefined
        )
      return new StepResponse({ deleted: false })
    }
  }
)
