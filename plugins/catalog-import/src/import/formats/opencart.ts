import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, ParsedProduct } from "../types"
import { htmlToText, isTrue, parseAmount, parseInteger, slugify, splitList, toGrams, UNKNOWN_WEIGHT_UNIT, ValueError } from "../values"

// The Export/Import Tool's product sheet. Column names carry the store language: name(en-gb), Name (bg).
const fields: FormatField[] = [
  { key: "product_id", label: "Product id", level: "product", required: false, multiple: false, column: "product_id", description: "", matches: /^product[ _]id$/i },
  { key: "name", label: "Name", level: "product", required: true, multiple: false, column: null, description: "name(en-gb) or Name (bg): any language.", matches: /^name\s*\(.+\)$/i },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: null, description: "HTML is converted to text.", matches: /^description\s*\(.+\)$/i },
  { key: "model", label: "Model", level: "variant", required: false, multiple: false, column: "model", description: "Used as the SKU when the SKU is empty." },
  { key: "sku", label: "SKU", level: "variant", required: false, multiple: false, column: "sku", description: "Matches existing products on re-import." },
  { key: "ean", label: "EAN", level: "variant", required: false, multiple: false, column: "ean", description: "The barcode; UPC when empty." },
  { key: "upc", label: "UPC", level: "variant", required: false, multiple: false, column: "upc", description: "" },
  { key: "quantity", label: "Quantity", level: "variant", required: false, multiple: false, column: "quantity", description: "Whole number." },
  { key: "subtract", label: "Subtract stock", level: "variant", required: false, multiple: false, column: "subtract", description: "false turns inventory tracking off." },
  { key: "price", label: "Price", level: "variant", required: true, multiple: false, column: "price", description: "Major units, dot as decimal separator." },
  { key: "special_price", label: "Special price", level: "variant", required: false, multiple: false, column: null, description: "Not imported; the row gets a warning.", matches: /^special( price)?$/i },
  { key: "status", label: "Status", level: "product", required: false, multiple: false, column: "status", description: "true or 1 is published." },
  { key: "image", label: "Image", level: "product", required: false, multiple: false, column: "image_name", description: "A path under image/, or a URL.", matches: /^image$/i },
  { key: "extra_images", label: "Extra images", level: "product", required: false, multiple: false, column: null, description: "Separated by | or ;.", matches: /^(extra|additional) images$/i },
  { key: "categories", label: "Categories", level: "product", required: false, multiple: false, column: "categories", description: "Names separated by |; ids are skipped.", matches: /^categor(y|ies)\s*\(.+\)$/i },
  { key: "tags", label: "Tags", level: "product", required: false, multiple: false, column: null, description: "Comma-separated.", matches: /^tags?\s*\(.+\)$/i },
  { key: "weight", label: "Weight", level: "variant", required: false, multiple: false, column: "weight", description: "Converted to grams." },
  { key: "weight_unit", label: "Weight unit", level: "variant", required: false, multiple: false, column: "weight_unit", description: "kg, g, lb or oz.", matches: /^weight class\s*\(.+\)$/i },
  { key: "seo_keyword", label: "SEO keyword", level: "product", required: false, multiple: false, column: null, description: "Becomes the handle.", matches: /^seo[ _]keyword$/i },
  { key: "options", label: "Option names", level: "product", required: false, multiple: false, column: null, description: "OpenCart options aren't imported; the row gets a warning.", matches: /^options names\s*\(.+\)$/i },
]

const ONLY_IDS = /^[\d,\s|]+$/

function categoriesOf(value: string): { categories: string[][]; warnings: string[] } {
  if (!value) {
    return { categories: [], warnings: [] }
  }
  if (ONLY_IDS.test(value)) {
    return { categories: [], warnings: ["Categories are exported as ids, not names, so they weren't imported"] }
  }
  return {
    categories: splitList(value, value.includes("|") ? "|" : ",").map((path) => splitList(path, ">")),
    warnings: [],
  }
}

function toProduct(row: CsvRow, context: ConvertContext): ParsedProduct {
  const { values } = row
  const title = values.name
  const handle = slugify(values.seo_keyword || title)
  try {
    const price = parseAmount(values.price, "Price")
    if (price === null) {
      throw new ValueError("Price is missing")
    }
    const stock = parseInteger(values.quantity, "Quantity")
    const separator = /[|;]/.test(values.extra_images) ? /[|;]/ : /,(?=\s*(https?:|catalog\/))/
    const { images, warnings: imageWarnings } = resolveImages(
      [values.image, ...values.extra_images.split(separator).map((image) => image.trim())].filter(Boolean),
      context.imageBaseUrl,
    )
    const { categories, warnings: categoryWarnings } = categoriesOf(values.categories)
    const weight = toGrams(parseAmount(values.weight, "Weight"), values.weight_unit)
    const warnings = [
      ...imageWarnings,
      ...(weight === null && Number(values.weight) > 0 ? [UNKNOWN_WEIGHT_UNIT] : []),
      ...categoryWarnings,
      ...(values.options ? ["OpenCart options aren't imported; add them as variants after the import"] : []),
    ]
    return {
      kind: "product",
      rows: [row.row],
      warnings,
      product: {
        handle,
        title,
        description: values.description ? htmlToText(values.description) : null,
        status: !values.status || isTrue(values.status) ? "published" : "draft",
        options: [],
        variants: [
          {
            title,
            sku: values.sku || values.model || null,
            barcode: values.ean || values.upc || null,
            options: {},
            price,
            sale_price: parseAmount(values.special_price, "Special price"),
            stock,
            manage_inventory: stock !== null && values.subtract.toLowerCase() !== "false" && values.subtract !== "0",
            allow_backorder: false,
            weight,
          },
        ],
        images,
        categories,
        tags: splitList(values.tags, ","),
      },
    }
  } catch (error) {
    if (error instanceof ValueError) {
      return { kind: "error", rows: [row.row], handle, title, reason: error.message }
    }
    throw error
  }
}

export const opencart: PlatformFormat = {
  platform: "opencart",
  label: "OpenCart",
  fields,
  convert: (rows, context) => {
    // A workbook saved whole puts its other sheets (images, specials, options…) below the products, each starting
    // with its own product_id header row.
    const end = rows.findIndex(({ values }) => /^product[ _]id$/i.test(values.product_id))
    return (end === -1 ? rows : rows.slice(0, end)).map((row) => toProduct(row, context))
  },
}
