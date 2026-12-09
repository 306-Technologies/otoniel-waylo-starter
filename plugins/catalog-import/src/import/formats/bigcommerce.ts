import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, SourceVariant, ParsedProduct } from "../types"
import { MAX_OPTIONS, MAX_VARIANTS } from "../check-product"
import { htmlToText, parseAmount, parseInteger, shown, slugify, splitList, UNKNOWN_WEIGHT_UNIT, ValueError } from "../values"

// The Bulk Edit export: a Product row, then its SKU rows (options in Product Name) and Rule rows.
const fields: FormatField[] = [
  { key: "item_type", label: "Item type", level: "product", required: true, multiple: false, column: "Item Type", description: "Product, SKU or Rule." },
  { key: "name", label: "Product name", level: "product", required: true, multiple: false, column: "Product Name", description: "On SKU rows it holds the options: [RB]Size=Small,[CS]Color=Blue:#0000FF." },
  { key: "sku", label: "Product code / SKU", level: "variant", required: false, multiple: false, column: "Product Code/SKU", description: "Matches existing products on re-import." },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: "Product Description", description: "HTML is converted to text." },
  { key: "price", label: "Price", level: "variant", required: true, multiple: false, column: "Price", description: "Major units. A SKU row without one takes the product's." },
  { key: "sale_price", label: "Sale price", level: "variant", required: false, multiple: false, column: "Sale Price", description: "Not imported; the row gets a warning." },
  { key: "weight", label: "Weight", level: "variant", required: false, multiple: false, column: "Product Weight", description: "Not imported: the export doesn't say its unit." },
  { key: "visible", label: "Visible", level: "product", required: false, multiple: false, column: "Product Visible?", description: "Y is published." },
  { key: "track_inventory", label: "Track inventory", level: "product", required: false, multiple: false, column: "Track Inventory", description: "by product, by option or none." },
  { key: "stock", label: "Current stock level", level: "variant", required: false, multiple: false, column: "Current Stock Level", description: "Whole number." },
  { key: "category", label: "Category", level: "product", required: false, multiple: false, column: "Category", description: "Paths like Shop All/Shirts, separated by ;." },
  { key: "image_urls", label: "Image URLs", level: "product", required: false, multiple: true, column: null, description: "Every Product Image URL column; used when present.", matches: /^Product Image URL - \d+$/i },
  { key: "image_files", label: "Image files", level: "product", required: false, multiple: true, column: null, description: "Every Product Image File column; used when there are no URLs.", matches: /^Product Image File - \d+$/i },
  { key: "barcode", label: "UPC / EAN", level: "variant", required: false, multiple: false, column: "Product UPC/EAN", description: "" },
  { key: "url", label: "Product URL", level: "product", required: false, multiple: false, column: "Product URL", description: "Becomes the handle." },
]

const type = (row: CsvRow) => row.values.item_type.trim().toLowerCase()

// "[RB]Size=Small,[CS]Color=Blue:#0000FF": a swatch adds ":#hex" or ":url" to its value.
function optionsOf(name: string): Record<string, string> {
  const parts = name.split(/,(?=\s*\[)/)
  if (parts.length > MAX_OPTIONS) {
    throw new ValueError(`A SKU row has more than ${MAX_OPTIONS} options`)
  }
  const options = new Map<string, string>()
  for (const part of parts) {
    const match = /^\s*\[[A-Z]+\]([^=]+)=(.*)$/.exec(part)
    if (!match) {
      throw new ValueError(`The SKU row's options aren't readable: "${shown(name)}"`)
    }
    options.set(match[1].trim(), match[2].replace(/:(#[0-9a-f]{3,8}|https?:\/\/\S+)$/i, "").trim())
  }
  return Object.fromEntries(options)
}

function toVariant(row: CsvRow, product: CsvRow, options: Record<string, string>, byOption: boolean): SourceVariant {
  const price = parseAmount(row.values.price || product.values.price, "Price")
  if (price === null) {
    throw new ValueError("Price is missing")
  }
  const tracked = byOption ? row : product
  const stock = parseInteger(tracked.values.stock, "Current stock level")
  const tracking = product.values.track_inventory.toLowerCase()
  return {
    title: Object.values(options).join(" / ") || product.values.name,
    sku: row.values.sku || null,
    barcode: row.values.barcode || null,
    options,
    price,
    sale_price: parseAmount(row.values.sale_price || product.values.sale_price, "Sale price"),
    stock: tracking === "none" ? null : stock,
    manage_inventory: tracking !== "none" && stock !== null,
    allow_backorder: false,
    weight: null,
  }
}

function toProduct(product: CsvRow, skus: CsvRow[], rules: number, context: ConvertContext): ParsedProduct {
  const rows = [product.row, ...skus.map(({ row }) => row)]
  const title = product.values.name
  const handle = slugify(product.values.url.replace(/^\/+|\/+$/g, "") || title)
  try {
    const byOption = product.values.track_inventory.toLowerCase() === "by option"
    if (skus.length > MAX_VARIANTS) {
      throw new ValueError(`The product has more than ${MAX_VARIANTS} SKUs`)
    }
    const optionSets = skus.map((sku) => optionsOf(sku.values.name))
    const titles = [...new Set(optionSets.flatMap((options) => Object.keys(options)))]
    if (titles.length > MAX_OPTIONS) {
      throw new ValueError(`The product has more than ${MAX_OPTIONS} options`)
    }
    const variants = skus.length
      ? skus.map((sku, index) => toVariant(sku, product, optionSets[index], byOption))
      : [toVariant(product, product, {}, false)]
    const resolved = resolveImages(
      splitList(product.values.image_urls || product.values.image_files, "|"),
      context.imageBaseUrl,
    )
    const warnings = [
      ...resolved.warnings,
      ...(rules ? [`${rules} product rule${rules > 1 ? "s" : ""} (price or weight changes per option) not imported`] : []),
      ...([product, ...skus].some(({ values }) => values.weight) ? [UNKNOWN_WEIGHT_UNIT] : []),
      ...(skus.length && !byOption && product.values.stock
        ? ["Stock was tracked for the product as a whole, so variants were imported without stock"]
        : []),
    ]
    return {
      kind: "product",
      rows,
      warnings,
      product: {
        handle,
        title,
        description: product.values.description ? htmlToText(product.values.description) : null,
        status: product.values.visible.toUpperCase() === "N" ? "draft" : "published",
        options: titles.map((optionTitle) => ({
          title: optionTitle,
          values: [...new Set(variants.map((variant) => variant.options[optionTitle]))],
        })),
        variants: skus.length && !byOption ? variants.map((variant) => ({ ...variant, stock: null, manage_inventory: false })) : variants,
        images: resolved.images,
        categories: splitList(product.values.category, ";").map((path) => splitList(path, "/")),
        tags: [],
      },
    }
  } catch (error) {
    if (error instanceof ValueError) {
      return { kind: "error", rows, handle, title, reason: error.message }
    }
    throw error
  }
}

function convert(rows: CsvRow[], context: ConvertContext): ParsedProduct[] {
  const products: ParsedProduct[] = []
  let current: { product: CsvRow; skus: CsvRow[]; rules: number } | null = null
  const flush = () => {
    if (current) {
      products.push(toProduct(current.product, current.skus, current.rules, context))
    }
  }
  for (const row of rows) {
    const kind = type(row)
    if (kind === "product") {
      flush()
      current = { product: row, skus: [], rules: 0 }
    } else if (kind === "sku" || kind === "variant") {
      if (current) {
        current.skus.push(row)
      } else {
        products.push({ kind: "error", rows: [row.row], handle: null, title: null, reason: "A SKU row comes before any Product row" })
      }
    } else if (kind === "rule" && current) {
      current.rules += 1
    }
  }
  flush()
  return products
}

export const bigcommerce: PlatformFormat = { platform: "bigcommerce", label: "BigCommerce", fields, convert }
