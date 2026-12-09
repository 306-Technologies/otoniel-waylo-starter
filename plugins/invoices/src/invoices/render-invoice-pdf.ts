import type { Content, TableCell, TDocumentDefinitions } from "pdfmake/interfaces"
import pdfmake = require("pdfmake")
import type { InvoiceDocument } from "./build-invoice-document"

const STANDARD_FONTS = new Set(["Helvetica", "Helvetica-Bold", "Helvetica-Oblique", "Helvetica-BoldOblique"])

// Only the built-in PDF fonts and data URLs load: never a local path or a URL.
pdfmake.setUrlAccessPolicy(() => false)
pdfmake.setLocalAccessPolicy((path) => STANDARD_FONTS.has(path))
pdfmake.setFonts({
  Helvetica: {
    normal: "Helvetica",
    bold: "Helvetica-Bold",
    italics: "Helvetica-Oblique",
    bolditalics: "Helvetica-BoldOblique",
  },
})

export type InvoiceLogo = {
  data_url: string
}

const block = (title: string, lines: string[]): Content => ({
  stack: [{ text: title, style: "label" }, ...lines.map((line) => ({ text: line }))],
})

const headerCell = (text: string, alignment: "left" | "right" = "left"): TableCell => ({
  text,
  style: "label",
  alignment,
})

export function toInvoicePdfDefinition(document: InvoiceDocument, logo: InvoiceLogo | null): TDocumentDefinitions {
  const details: [string, string][] = [
    ["Invoice number", document.number],
    ["Invoice date", document.issued_on],
    ...(document.due_on ? [["Due date", document.due_on] satisfies [string, string]] : []),
    ["Order", document.order_reference],
    ...(document.po_number ? [["PO number", document.po_number] satisfies [string, string]] : []),
    ...(document.payment.method ? [["Payment method", document.payment.method] satisfies [string, string]] : []),
    ["Payment status", document.payment.status],
  ]

  const parties: Content[] = [
    block("Bill to", document.buyer.length ? document.buyer : ["-"]),
    block("Billing address", document.billing_address.length ? document.billing_address : ["-"]),
    block("Shipping address", document.shipping_address.length ? document.shipping_address : ["-"]),
  ]

  const itemRows: TableCell[][] = document.items.map((item) => [
    {
      stack: [
        { text: item.description },
        ...(item.variant ? [{ text: item.variant, style: "muted" }] : []),
        ...(item.sku ? [{ text: `SKU ${item.sku}`, style: "muted" }] : []),
      ],
    },
    { text: item.quantity, alignment: "right" },
    { text: item.unit_price, alignment: "right" },
    { text: item.amount, alignment: "right" },
  ])

  return {
    info: { title: `Invoice ${document.number}` },
    pageSize: "A4",
    pageMargins: [40, 40, 40, 60],
    defaultStyle: { font: "Helvetica", fontSize: 9, lineHeight: 1.25 },
    styles: {
      title: { fontSize: 20, bold: true },
      seller: { fontSize: 12, bold: true },
      label: { fontSize: 8, bold: true, color: "#555555", margin: [0, 0, 0, 2] },
      muted: { fontSize: 8, color: "#666666" },
    },
    footer: (currentPage, pageCount) => ({
      text: `${document.number} · Page ${currentPage} of ${pageCount}`,
      alignment: "center",
      style: "muted",
      margin: [0, 20, 0, 0],
    }),
    content: [
      {
        columns: [
          {
            width: "*",
            stack: [
              ...(logo ? [{ image: logo.data_url, fit: [140, 60] as [number, number], margin: [0, 0, 0, 8] as [number, number, number, number] }] : []),
              ...(document.seller.name ? [{ text: document.seller.name, style: "seller" }] : []),
              ...document.seller.lines.map((line) => ({ text: line })),
            ],
          },
          {
            width: "auto",
            stack: [
              { text: "Invoice", style: "title", alignment: "right", margin: [0, 0, 0, 8] },
              {
                table: {
                  body: details.map(([label, value]) => [
                    { text: label, style: "label", alignment: "right", noWrap: true },
                    { text: value, alignment: "right", noWrap: true },
                  ]),
                },
                layout: "noBorders",
              },
            ],
          },
        ],
        columnGap: 24,
      },
      { columns: parties, columnGap: 16, margin: [0, 24, 0, 24] },
      {
        table: {
          headerRows: 1,
          widths: ["*", 50, 80, 80],
          body: [
            [headerCell("Item"), headerCell("Qty", "right"), headerCell("Unit price", "right"), headerCell("Amount", "right")],
            ...itemRows,
          ],
        },
        layout: "lightHorizontalLines",
      },
      {
        columns: [
          { width: "*", text: "" },
          {
            width: 240,
            table: {
              widths: ["*", "auto"],
              body: document.totals.map((row) => [
                { text: row.label, bold: row.emphasis },
                { text: row.amount, alignment: "right", bold: row.emphasis },
              ]),
            },
            layout: "lightHorizontalLines",
          },
        ],
        margin: [0, 16, 0, 0],
      },
      ...(document.notes ? [{ text: document.notes, margin: [0, 32, 0, 0] as [number, number, number, number] }] : []),
    ],
  }
}

export async function renderInvoicePdf(document: InvoiceDocument, logo: InvoiceLogo | null): Promise<Buffer> {
  return pdfmake.createPdf(toInvoicePdfDefinition(document, logo)).getBuffer()
}
