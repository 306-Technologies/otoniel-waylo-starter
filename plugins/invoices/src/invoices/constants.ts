export const INVOICE_ISSUED_EVENT = "invoice.issued"

export const INVOICE_NUMBERING_LOCK = "invoices:numbering"

export const orderInvoiceLock = (orderId: string): string => `invoices:order:${orderId}`
