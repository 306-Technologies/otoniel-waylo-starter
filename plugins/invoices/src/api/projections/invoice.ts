import type { IFileModuleService, Logger, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { getHighestInvoiceNumber, getInvoiceSettings } from "../../invoices/invoice-settings"
import { nextDisplayNumber } from "../../invoices/numbering"
import { INVOICE_MODULE } from "../../modules/invoice"
import type InvoiceModuleService from "../../modules/invoice/service"

export type Invoice = AdminApiComponents["schemas"]["Invoice"]
export type InvoiceSettings = AdminApiComponents["schemas"]["InvoiceSettings"]

type InvoiceRow = Awaited<ReturnType<InvoiceModuleService["listInvoices"]>>[number]

export type InvoiceWithFile = { invoice: Invoice; file_id: string }

const service = (container: MedusaContainer) => container.resolve<InvoiceModuleService>(INVOICE_MODULE)

export const toInvoice = (row: InvoiceRow): Invoice => ({
  id: row.id,
  order_id: row.order_id,
  number: row.number,
  display_number: row.display_number,
  status: row.status,
  issued_at: new Date(row.issued_at).toISOString(),
  generated_at: new Date(row.generated_at).toISOString(),
})

export async function assertOrderExists(container: MedusaContainer, orderId: string): Promise<void> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "order", fields: ["id"], filters: { id: orderId } })
  if (!data.length) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Order with id ${orderId} was not found`)
  }
}

export async function findOrderInvoice(container: MedusaContainer, orderId: string): Promise<InvoiceWithFile | null> {
  const [row] = await service(container).listInvoices({ order_id: orderId }, { take: 1 })
  return row ? { invoice: toInvoice(row), file_id: row.file_id } : null
}

export async function readInvoicePdf(
  container: MedusaContainer,
  orderId: string
): Promise<{ filename: string; content: Buffer }> {
  const found = await findOrderInvoice(container, orderId)
  if (!found) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Order with id ${orderId} has no invoice`)
  }
  try {
    const content = await container.resolve<IFileModuleService>(Modules.FILE).getAsBuffer(found.file_id)
    return { filename: `${found.invoice.number}.pdf`, content }
  } catch (error) {
    container
      .resolve<Logger>(ContainerRegistrationKeys.LOGGER)
      .error(`[invoices] Couldn't read the PDF of invoice ${found.invoice.id}`, error instanceof Error ? error : undefined)
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Couldn't read the PDF of invoice ${found.invoice.number}`)
  }
}

async function logoUrl(container: MedusaContainer, fileId: string | null): Promise<string | null> {
  if (!fileId) {
    return null
  }
  const file = await container
    .resolve<IFileModuleService>(Modules.FILE)
    .retrieveFile(fileId)
    .catch(() => null)
  return file?.url ?? null
}

export async function retrieveInvoiceSettings(container: MedusaContainer): Promise<InvoiceSettings> {
  const invoices = service(container)
  const settings = await getInvoiceSettings(invoices)
  return {
    company_name: settings.company_name,
    address: settings.address,
    tax_id: settings.tax_id,
    email: settings.email,
    phone: settings.phone,
    logo_file_id: settings.logo_file_id,
    logo_url: await logoUrl(container, settings.logo_file_id),
    number_prefix: settings.number_prefix,
    next_number: nextDisplayNumber(await getHighestInvoiceNumber(invoices), settings.next_number),
    notes: settings.notes,
  }
}
