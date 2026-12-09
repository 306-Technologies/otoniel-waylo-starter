const HEADER = [
  "Handle", "Title", "Description", "Status", "SKU", "Barcode", "Price", "Stock", "Weight (g)",
  "Option 1 Name", "Option 1 Value", "Option 2 Name", "Option 2 Value", "Option 3 Name", "Option 3 Value",
  "Images", "Categories", "Tags",
]

const EXAMPLES = [
  ["classic-tee", "Classic Tee", "Soft cotton tee.", "published", "TEE-S", "", "19.99", "25", "180",
    "Size", "S", "", "", "", "", "https://example.com/tee.jpg", "Clothing > Shirts", "cotton"],
  ["classic-tee", "", "", "", "TEE-M", "", "19.99", "40", "190", "Size", "M", "", "", "", "", "", "", ""],
  ["canvas-tote", "Canvas Tote", "Sturdy everyday bag.", "draft", "TOTE-1", "0123456789012", "24.50", "10", "350",
    "", "", "", "", "", "", "https://example.com/tote.jpg|https://example.com/tote-2.jpg", "Bags|Accessories > Bags",
    "canvas|eco"],
]

const quote = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

export const TEMPLATE_CSV = [HEADER, ...EXAMPLES].map((row) => row.map(quote).join(",")).join("\n") + "\n"
