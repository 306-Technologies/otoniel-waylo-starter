import { buildInvoiceDocument, type BuildInvoiceDocumentInput, taxRows } from "../build-invoice-document"
import type { InvoiceOrder } from "../invoice-order"

const vat = { code: "VAT", rate: 10, description: "Sales tax" }

const order = (overrides: Partial<InvoiceOrder> = {}): InvoiceOrder => ({
  id: "order_1",
  display_id: 1042,
  customer_id: "cus_1",
  currency_code: "usd",
  email: "buyer@example.com",
  metadata: { po_number: " PO-7781 " },
  customer: { first_name: "Dana", last_name: "Buyer", email: "buyer@example.com" },
  company: { id: "comp_1", name: "Acme Corp", tax_id: "US-99" },
  billing_address: {
    first_name: "Dana",
    last_name: "Buyer",
    company: "Acme Corp",
    address_1: "1 Main St",
    city: "Springfield",
    province: "IL",
    postal_code: "62701",
    country_code: "us",
  },
  shipping_address: { address_1: "2 Dock Rd", city: "Springfield", country_code: "us" },
  items: [
    {
      id: "item_1",
      title: "Nitrile gloves",
      subtitle: "Large / Box of 100",
      variant_sku: "GLV-L-100",
      quantity: 10,
      unit_price: 12.5,
      subtotal: "125",
      discount_subtotal: 25,
      tax_lines: [vat, { code: "EXCISE", rate: 2, description: "Excise" }],
    },
    {
      id: "item_2",
      title: "Face shield",
      subtitle: null,
      variant_sku: null,
      quantity: 2,
      unit_price: 30,
      subtotal: 60,
      discount_subtotal: 0,
      tax_lines: [vat],
    },
  ],
  shipping_methods: [{ id: "sm_1", name: "Ground", subtotal: 15, discount_total: 0, tax_lines: [vat] }],
  payment_collections: [
    {
      status: "partially_captured",
      captured_amount: 50,
      refunded_amount: 0,
      payments: [{ provider_id: "pp_invoice_waylo-pay" }],
    },
  ],
  item_subtotal: 185,
  shipping_subtotal: 15,
  discount_subtotal: 25,
  credit_line_total: 0,
  tax_total: 19.5,
  total: 194.5,
  ...overrides,
})

const input = (overrides: Partial<BuildInvoiceDocumentInput> = {}): BuildInvoiceDocumentInput => ({
  order: order(),
  company: { name: "Acme Corp", tax_id: "US-99" },
  seller: {
    company_name: "Seller Supply Co.",
    address: "100 Market Street\n\nChicago, IL 60601",
    tax_id: "US-12",
    email: "billing@seller.example",
    phone: null,
    notes: "  Pay within 30 days.  ",
  },
  number: "INV-000042",
  issued_at: "2026-12-03T23:30:00.000Z",
  due_at: "2027-01-02T00:00:00.000Z",
  ...overrides,
})

describe("taxRows", () => {
  it("adds up each tax across items and shipping, on the discounted amount", () => {
    expect(taxRows(order())).toEqual([
      { label: "Sales tax (10%)", amount: 17.5 },
      { label: "Excise (2%)", amount: 2 },
    ])
  })

  it("uses a tax line's own total when it has one", () => {
    const rows = taxRows(
      order({
        items: [{ id: "i", title: "x", quantity: 1, unit_price: 10, subtotal: 10, tax_lines: [{ ...vat, total: 0.99 }] }],
        shipping_methods: [],
      })
    )
    expect(rows).toEqual([{ label: "Sales tax (10%)", amount: 0.99 }])
  })
})

describe("buildInvoiceDocument", () => {
  it("lays out the order's totals in the order's currency", () => {
    expect(buildInvoiceDocument(input()).totals).toEqual([
      { label: "Subtotal", amount: "$185.00", emphasis: false },
      { label: "Discount", amount: "-$25.00", emphasis: false },
      { label: "Shipping", amount: "$15.00", emphasis: false },
      { label: "Sales tax (10%)", amount: "$17.50", emphasis: false },
      { label: "Excise (2%)", amount: "$2.00", emphasis: false },
      { label: "Total", amount: "$194.50", emphasis: true },
      { label: "Paid", amount: "-$50.00", emphasis: false },
      { label: "Amount due", amount: "$144.50", emphasis: true },
    ])
  })

  it("lists each line item with SKU, quantity, unit price and amount", () => {
    expect(buildInvoiceDocument(input()).items).toEqual([
      {
        description: "Nitrile gloves",
        variant: "Large / Box of 100",
        sku: "GLV-L-100",
        quantity: "10",
        unit_price: "$12.50",
        amount: "$125.00",
      },
      { description: "Face shield", variant: null, sku: null, quantity: "2", unit_price: "$30.00", amount: "$60.00" },
    ])
  })

  it("prints the seller, the buyer's company, addresses, PO number and net terms due date", () => {
    const document = buildInvoiceDocument(input())

    expect(document).toMatchObject({
      number: "INV-000042",
      issued_on: "Dec 3, 2026",
      due_on: "Jan 2, 2027",
      order_reference: "#1042",
      po_number: "PO-7781",
      seller: {
        name: "Seller Supply Co.",
        lines: ["100 Market Street", "Chicago, IL 60601", "billing@seller.example", "Tax ID: US-12"],
      },
      buyer: ["Acme Corp", "Dana Buyer", "buyer@example.com", "Tax ID: US-99"],
      billing_address: ["Dana Buyer", "Acme Corp", "1 Main St", "Springfield, IL, 62701", "United States"],
      shipping_address: ["2 Dock Rd", "Springfield", "United States"],
      payment: { method: "Pay by invoice", status: "Partially paid" },
      notes: "Pay within 30 days.",
    })
  })

  it("leaves out what the order doesn't have", () => {
    const document = buildInvoiceDocument(
      input({
        order: order({
          metadata: null,
          company: null,
          discount_subtotal: 0,
          payment_collections: [],
          tax_total: 0,
          items: [{ id: "i", title: "Gloves", quantity: 1, unit_price: 10, subtotal: 10, tax_lines: [] }],
          shipping_methods: [],
          item_subtotal: 10,
          shipping_subtotal: 0,
          total: 10,
        }),
        company: null,
        due_at: null,
      })
    )

    expect(document.po_number).toBeNull()
    expect(document.due_on).toBeNull()
    expect(document.buyer).toEqual(["Dana Buyer", "buyer@example.com"])
    expect(document.payment).toEqual({ method: null, status: "Not paid" })
    expect(document.totals.map((row) => row.label)).toEqual(["Subtotal", "Shipping", "Total", "Amount due"])
  })

  it("marks a fully captured order as paid and formats other currencies", () => {
    const document = buildInvoiceDocument(
      input({
        order: order({
          currency_code: "eur",
          payment_collections: [{ status: "completed", captured_amount: 194.5, payments: [{ provider_id: "pp_stripe_stripe" }] }],
        }),
      })
    )

    expect(document.payment).toEqual({ method: "stripe", status: "Paid" })
    expect(document.totals.at(-1)).toEqual({ label: "Amount due", amount: "€0.00", emphasis: true })
  })
})
