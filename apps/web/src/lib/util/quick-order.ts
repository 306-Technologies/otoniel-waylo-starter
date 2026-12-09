import type { QuickOrderRowInput } from "@/types/quick-order"

export const MAX_QUICK_ORDER_ROWS = 500
export const MAX_CSV_BYTES = 1_000_000

// One SKU per line, then an optional quantity after a comma, tab or space. A missing quantity means 1; anything
// that isn't a number goes to the server as 0, so it comes back as an invalid row with its line number.
export function parseSkuLines(text: string): QuickOrderRowInput[] {
  return text
    .split(/\r\n|\n|\r/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^(.*?)[\s,;\t]+(\S+)$/)
      if (!match) {
        return { sku: line, quantity: 1 }
      }
      const quantity = Number(match[2])
      return { sku: match[1].trim(), quantity: Number.isFinite(quantity) ? quantity : 0 }
    })
}
