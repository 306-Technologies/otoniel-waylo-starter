import type { IFileModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { RenderedOrderInvoice } from "./render-order-invoice"

// Private: invoices are only ever served through the invoice routes, which check access.
export const uploadInvoiceFileStep = createStep(
  "upload-invoice-file",
  async (input: RenderedOrderInvoice, { container }) => {
    const files = container.resolve<IFileModuleService>(Modules.FILE)
    const file = await files.createFiles({
      filename: input.filename,
      mimeType: "application/pdf",
      content: input.content,
      access: "private",
    })
    return new StepResponse({ file_id: file.id }, file.id)
  },
  async (fileId, { container }) => {
    if (!fileId) {
      return
    }
    await container.resolve<IFileModuleService>(Modules.FILE).deleteFiles(fileId)
  }
)
