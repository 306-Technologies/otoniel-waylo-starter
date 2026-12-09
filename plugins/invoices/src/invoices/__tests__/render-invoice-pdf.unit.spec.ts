import type { InvoiceDocument } from "../build-invoice-document"
import { renderInvoicePdf, toInvoicePdfDefinition } from "../render-invoice-pdf"

const document: InvoiceDocument = {
  number: "INV-000042",
  issued_on: "Dec 3, 2026",
  due_on: "Jan 2, 2027",
  order_reference: "#1042",
  po_number: "PO-7781",
  seller: { name: "Seller Supply Co.", lines: ["100 Market Street"] },
  buyer: ["Acme Corp"],
  billing_address: ["1 Main St"],
  shipping_address: [],
  items: [{ description: "Gloves", variant: "Large", sku: "GLV-L", quantity: "2", unit_price: "€5.00", amount: "€10.00" }],
  totals: [{ label: "Total", amount: "€10.00", emphasis: true }],
  payment: { method: "Pay by invoice", status: "Not paid" },
  notes: "Thank you.",
}

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="

describe("renderInvoicePdf", () => {
  it("renders a PDF with the built-in fonts", async () => {
    const pdf = await renderInvoicePdf(document, { data_url: PNG })
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-")
  })

  it("refuses images from a path or a URL", async () => {
    await expect(renderInvoicePdf(document, { data_url: "/etc/hosts" })).rejects.toThrow("resource access policy")
    await expect(renderInvoicePdf(document, { data_url: "https://example.com/logo.png" })).rejects.toThrow()
  })

  it("only prints optional details that are present", () => {
    const definition = JSON.stringify(
      toInvoicePdfDefinition({ ...document, due_on: null, po_number: null, payment: { method: null, status: "Paid" } }, null)
    )
    expect(definition).not.toContain("Due date")
    expect(definition).not.toContain("PO number")
    expect(definition).not.toContain("Payment method")
    expect(definition).toContain("Payment status")
  })
})
