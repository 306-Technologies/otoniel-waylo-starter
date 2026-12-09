import { OPTION_SLOTS, optionFields } from "../fields"
import { groupRows } from "../group-rows"
import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, SourceVariant, ParsedProduct } from "../types"
import { htmlToText, parseAmount, parseInteger, shown, slugify, splitList, ValueError } from "../values"

const fields: FormatField[] = [
  { key: "handle", label: "Handle", level: "product", required: false, multiple: false, column: "Handle", description: "Groups the rows of one product; turned into a handle. Without one, each row is its own product." },
  { key: "title", label: "Title", level: "product", required: true, multiple: false, column: "Title", description: "" },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: "Description", description: "HTML is converted to text." },
  { key: "status", label: "Status", level: "product", required: false, multiple: false, column: "Status", description: "published or draft. Empty is published." },
  { key: "images", label: "Images", level: "product", required: false, multiple: true, column: "Images", description: "https URLs separated by |. The first is the thumbnail." },
  { key: "categories", label: "Categories", level: "product", required: false, multiple: true, column: "Categories", description: "Paths separated by |, levels by >." },
  { key: "tags", label: "Tags", level: "product", required: false, multiple: true, column: "Tags", description: "Separated by |." },
  ...optionFields((slot, part) => `Option ${slot} ${part}`),
  { key: "sku", label: "SKU", level: "variant", required: false, multiple: false, column: "SKU", description: "Matches existing products on re-import." },
  { key: "barcode", label: "Barcode", level: "variant", required: false, multiple: false, column: "Barcode", description: "" },
  { key: "price", label: "Price", level: "variant", required: true, multiple: false, column: "Price", description: "Major units, dot as decimal separator." },
  { key: "stock", label: "Stock", level: "variant", required: false, multiple: false, column: "Stock", description: "Whole number. Turns on inventory tracking." },
  { key: "weight", label: "Weight (g)", level: "variant", required: false, multiple: false, column: "Weight (g)", description: "Grams." },
]

function toVariant({ values }: CsvRow, optionTitles: string[], productTitle: string): SourceVariant {
  const price = parseAmount(values.price, "Price")
  if (price === null) {
    throw new ValueError("Price is missing")
  }
  const options: Record<string, string> = {}
  OPTION_SLOTS.forEach((slot, index) => {
    if (optionTitles[index]) {
      options[optionTitles[index]] = values[`option_${slot}_value`]
    }
  })
  const stock = parseInteger(values.stock, "Stock")
  return {
    title: Object.values(options).join(" / ") || productTitle,
    sku: values.sku || null,
    barcode: values.barcode || null,
    options,
    price,
    sale_price: null,
    stock,
    manage_inventory: stock !== null,
    allow_backorder: false,
    weight: parseAmount(values.weight, "Weight"),
  }
}

function toProduct(handle: string, rows: CsvRow[], context: ConvertContext): ParsedProduct {
  const rowNumbers = rows.map(({ row }) => row)
  const first = rows[0].values
  const title = first.title
  const optionTitles = OPTION_SLOTS.map((slot) => first[`option_${slot}_name`])

  try {
    const status = (first.status || "published").toLowerCase()
    if (status !== "published" && status !== "draft") {
      throw new ValueError(`Status must be published or draft: "${shown(first.status)}"`)
    }
    const variants = rows.map((row) => toVariant(row, optionTitles, title))
    const { images, warnings } = resolveImages(splitList(first.images, "|"), context.imageBaseUrl)
    return {
      kind: "product",
      rows: rowNumbers,
      warnings,
      product: {
        handle,
        title,
        description: first.description ? htmlToText(first.description) : null,
        status,
        options: optionTitles.filter(Boolean).map((optionTitle) => ({
          title: optionTitle,
          values: [...new Set(variants.map((variant) => variant.options[optionTitle]))],
        })),
        variants,
        images,
        categories: splitList(first.categories, "|").map((path) => splitList(path, ">")),
        tags: splitList(first.tags, "|"),
      },
    }
  } catch (error) {
    if (error instanceof ValueError) {
      return { kind: "error", rows: rowNumbers, handle, title, reason: error.message }
    }
    throw error
  }
}

function convert(rows: CsvRow[], context: ConvertContext): ParsedProduct[] {
  const groups = groupRows(rows, ({ row, values }) => (values.handle ? `handle ${values.handle}` : `row ${row}`))
  return [...groups.values()].map((group) => {
    const handle = slugify(group[0].values.handle || group[0].values.title)
    return handle
      ? toProduct(handle, group, context)
      : {
          kind: "error",
          rows: group.map(({ row }) => row),
          handle: null,
          title: null,
          reason: "Can't make a handle from this row: add a Handle column, or a title with letters or digits",
        }
  })
}

export const waylo: PlatformFormat = { platform: "waylo", label: "Custom CSV", fields, convert }
