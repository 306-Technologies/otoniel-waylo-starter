export const orderInvoiceKeys = {
  all: ["order-invoice"] as const,
  detail: (orderId: string) => [...orderInvoiceKeys.all, orderId] as const,
}
