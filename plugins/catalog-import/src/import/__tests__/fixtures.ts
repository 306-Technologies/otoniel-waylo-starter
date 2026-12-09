export const SHOPIFY_HEADERS = [
  "Handle", "Title", "Body (HTML)", "Vendor", "Product Category", "Type", "Tags", "Published",
  "Option1 Name", "Option1 Value", "Option1 Linked To", "Option2 Name", "Option2 Value", "Option2 Linked To",
  "Option3 Name", "Option3 Value", "Option3 Linked To", "Variant SKU", "Variant Grams", "Variant Inventory Tracker",
  "Variant Inventory Qty", "Variant Inventory Policy", "Variant Fulfillment Service", "Variant Price",
  "Variant Compare At Price", "Variant Requires Shipping", "Variant Taxable", "Variant Barcode", "Image Src",
  "Image Position", "Image Alt Text", "Gift Card", "SEO Title", "SEO Description", "Variant Image",
  "Variant Weight Unit", "Variant Tax Code", "Cost per item", "Status",
]

const quote = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

export function csv(headers: string[], rows: Record<string, string>[]): Buffer {
  const lines = [headers, ...rows.map((row) => headers.map((header) => row[header] ?? ""))]
  return Buffer.from(lines.map((line) => line.map(quote).join(",")).join("\n") + "\n", "utf8")
}

export const shopifyExport = () =>
  csv(SHOPIFY_HEADERS, [
    {
      Handle: "classic-tee",
      Title: "Classic Tee",
      "Body (HTML)": "<p>Soft cotton, <strong>heavy</strong>.</p>\n<p>Second line</p>",
      "Product Category": "Apparel & Accessories > Clothing > Shirts & Tops",
      Tags: "cotton, summer",
      Published: "TRUE",
      "Option1 Name": "Size",
      "Option1 Value": "S",
      "Option2 Name": "Color",
      "Option2 Value": "Black",
      "Variant SKU": "TEE-S-BLK",
      "Variant Grams": "180",
      "Variant Inventory Tracker": "shopify",
      "Variant Inventory Qty": "12",
      "Variant Inventory Policy": "deny",
      "Variant Price": "19.99",
      "Variant Compare At Price": "24.99",
      "Image Src": "https://cdn.example.com/tee-2.jpg",
      "Image Position": "2",
      "Gift Card": "FALSE",
      Status: "active",
    },
    {
      Handle: "classic-tee",
      "Option1 Value": "M",
      "Option2 Value": "Black",
      "Variant SKU": "TEE-M-BLK",
      "Variant Grams": "190",
      "Variant Inventory Tracker": "shopify",
      "Variant Inventory Qty": "0",
      "Variant Inventory Policy": "continue",
      "Variant Price": "21.99",
      "Image Src": "https://cdn.example.com/tee-1.jpg",
      "Image Position": "1",
      "Variant Image": "https://cdn.example.com/tee-m.jpg",
    },
    { Handle: "classic-tee", "Image Src": "https://cdn.example.com/tee-3.jpg", "Image Position": "3" },
    {
      Handle: "gift-card",
      Title: "Gift Card",
      "Option1 Name": "Denominations",
      "Option1 Value": "$10",
      "Variant Price": "10.00",
      "Gift Card": "TRUE",
      Status: "active",
    },
    {
      Handle: "mug",
      Title: "Mug",
      "Option1 Name": "Title",
      "Option1 Value": "Default Title",
      "Variant SKU": "MUG-1",
      "Variant Price": "twelve",
      Status: "draft",
    },
    {
      Handle: "poster",
      Title: "Poster",
      "Option1 Name": "Title",
      "Option1 Value": "Default Title",
      "Variant SKU": "POSTER-1",
      "Variant Price": "9",
      Status: "draft",
    },
  ])
