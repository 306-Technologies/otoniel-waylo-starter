import type { StoreApiComponents } from "@waylo-commerce/types"

export type OrderInvoice = StoreApiComponents["schemas"]["Invoice"]

export type InvoicePdf = {
  filename: string
  content_base64: string
}
