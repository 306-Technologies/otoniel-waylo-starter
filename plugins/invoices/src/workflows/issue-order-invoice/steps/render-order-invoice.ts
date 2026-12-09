import { randomUUID } from "node:crypto"
import type { IFileModuleService, Logger, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { InvoiceDocument } from "../../../invoices/build-invoice-document"
import { logoMimeType } from "../../../invoices/logo"
import { type InvoiceLogo, renderInvoicePdf } from "../../../invoices/render-invoice-pdf"

export type RenderOrderInvoiceInput = {
  document: InvoiceDocument | null
  logo_file_id: string | null
}

export type RenderedOrderInvoice = {
  filename: string
  content: string
}

// A logo that's missing or not a PNG or JPEG is left off rather than failing the invoice.
async function loadLogo(container: MedusaContainer, fileId: string | null): Promise<InvoiceLogo | null> {
  if (!fileId) {
    return null
  }
  const logger = container.resolve<Logger>(ContainerRegistrationKeys.LOGGER)
  try {
    const files = container.resolve<IFileModuleService>(Modules.FILE)
    const buffer = await files.getAsBuffer(fileId)
    const mime = logoMimeType(buffer)
    if (!mime) {
      logger.warn(`[invoices] Logo ${fileId} is not a PNG or JPEG, leaving it off`)
      return null
    }
    return { data_url: `data:${mime};base64,${buffer.toString("base64")}` }
  } catch (error) {
    logger.error(`[invoices] Couldn't load logo ${fileId}, leaving it off`, error instanceof Error ? error : undefined)
    return null
  }
}

// The local file provider serves private files from `static/` under a timestamped name, so
// the stored name needs a random part: sequential invoice numbers alone are guessable.
const storedFilename = (number: string) => `${number.replace(/[^A-Za-z0-9_-]/g, "-")}-${randomUUID()}.pdf`

export const renderOrderInvoiceStep = createStep(
  "render-order-invoice",
  async (input: RenderOrderInvoiceInput, { container }) => {
    if (!input.document) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No invoice to render")
    }
    try {
      const pdf = await renderInvoicePdf(input.document, await loadLogo(container, input.logo_file_id))
      return new StepResponse<RenderedOrderInvoice>({
        filename: storedFilename(input.document.number),
        content: pdf.toString("base64"),
      })
    } catch (error) {
      container
        .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
        .error(`[invoices] Couldn't render invoice ${input.document.number}`, error instanceof Error ? error : undefined)
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Couldn't render invoice ${input.document.number}`)
    }
  }
)
