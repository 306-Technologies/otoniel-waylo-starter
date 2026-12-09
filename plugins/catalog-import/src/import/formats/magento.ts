import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, SourceVariant, ParsedProduct } from "../types"
import { MedusaError } from "@medusajs/framework/utils"
import { MAX_OPTIONS, MAX_VARIANTS } from "../check-product"
import { MAX_ROWS } from "../csv"
import { htmlToText, parseAmount, parseInteger, shown, slugify, splitList, UNKNOWN_WEIGHT_UNIT, ValueError } from "../values"

const fields: FormatField[] = [
  { key: "sku", label: "SKU", level: "variant", required: true, multiple: false, column: "sku", description: "Every Magento product, child or not, has one." },
  { key: "product_type", label: "Product type", level: "product", required: true, multiple: false, column: "product_type", description: "simple, virtual or configurable; bundle, grouped and downloadable are skipped." },
  { key: "name", label: "Name", level: "product", required: true, multiple: false, column: "name", description: "" },
  { key: "url_key", label: "URL key", level: "product", required: false, multiple: false, column: "url_key", description: "Becomes the handle." },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: "description", description: "HTML is converted to text." },
  { key: "short_description", label: "Short description", level: "product", required: false, multiple: false, column: "short_description", description: "Used when there is no description." },
  { key: "categories", label: "Categories", level: "product", required: false, multiple: false, column: "categories", description: "Paths like Default Category/Men/Tops; the root category is dropped." },
  { key: "price", label: "Price", level: "variant", required: true, multiple: false, column: "price", description: "Major units, dot as decimal separator." },
  { key: "special_price", label: "Special price", level: "variant", required: false, multiple: false, column: "special_price", description: "Not imported; the row gets a warning." },
  { key: "qty", label: "Quantity", level: "variant", required: false, multiple: false, column: "qty", description: "Whole number." },
  { key: "manage_stock", label: "Manage stock", level: "variant", required: false, multiple: false, column: "manage_stock", description: "0 turns inventory tracking off." },
  { key: "allow_backorders", label: "Backorders", level: "variant", required: false, multiple: false, column: "allow_backorders", description: "1 or 2 allows backorders." },
  { key: "weight", label: "Weight", level: "variant", required: false, multiple: false, column: "weight", description: "Not imported: the export doesn't say its unit." },
  { key: "product_online", label: "Enabled", level: "product", required: false, multiple: false, column: "product_online", description: "1 is published, 2 is draft." },
  { key: "visibility", label: "Visibility", level: "product", required: false, multiple: false, column: "visibility", description: "" },
  { key: "store_view_code", label: "Store view", level: "product", required: false, multiple: false, column: "store_view_code", description: "Rows for a store view are translations and are ignored." },
  { key: "base_image", label: "Base image", level: "product", required: false, multiple: false, column: "base_image", description: "A path under media/catalog/product, or a URL." },
  { key: "additional_images", label: "Additional images", level: "product", required: false, multiple: false, column: "additional_images", description: "Comma-separated paths or URLs." },
  { key: "configurable_variations", label: "Configurable variations", level: "product", required: false, multiple: false, column: "configurable_variations", description: "sku=…,color=Red|sku=…,color=Blue" },
  { key: "configurable_variation_labels", label: "Variation labels", level: "product", required: false, multiple: false, column: "configurable_variation_labels", description: "color=Color,size=Size" },
]

const NOT_SOLD = new Set(["bundle", "grouped", "downloadable", "giftcard"])

const pairs = (value: string): Map<string, string> =>
  new Map(
    splitList(value, ",").flatMap((pair) => {
      const at = pair.indexOf("=")
      return at > 0 ? [[pair.slice(0, at).trim(), pair.slice(at + 1).trim()] as const] : []
    }),
  )

const labelFor = (code: string, labels: Map<string, string>) =>
  labels.get(code) ?? code.replace(/_/g, " ").replace(/^\w/, (letter) => letter.toUpperCase())

// Magento separates category paths with commas in its exports (and pipes in some docs); the first level is the root.
const categoriesOf = (value: string): string[][] =>
  value
    .split(/[,|]/)
    .map((path) => path.split("/").map((part) => part.trim()).filter(Boolean).slice(1))
    .filter((path) => path.length)

function toVariant(row: CsvRow, title: string, options: Record<string, string>, parent?: CsvRow): SourceVariant {
  const price = parseAmount(row.values.price || parent?.values.price || "", "Price")
  if (price === null) {
    throw new ValueError(`Price is missing for SKU "${shown(row.values.sku)}"`)
  }
  const stock = parseInteger(row.values.qty, "Quantity")
  return {
    title: Object.values(options).join(" / ") || title,
    sku: row.values.sku || null,
    barcode: null,
    options,
    price,
    sale_price: parseAmount(row.values.special_price, "Special price"),
    stock,
    manage_inventory: stock !== null && row.values.manage_stock !== "0",
    allow_backorder: row.values.allow_backorders === "1" || row.values.allow_backorders === "2",
    weight: null,
  }
}

function imagesOf(rows: CsvRow[]): string[] {
  return rows.flatMap(({ values }) => [values.base_image, ...splitList(values.additional_images, ",")].filter(Boolean))
}

function toProduct(row: CsvRow, children: Map<string, CsvRow>, context: ConvertContext): ParsedProduct {
  const title = row.values.name
  const handle = slugify(row.values.url_key || title)
  const rowNumbers = [row.row]
  try {
    let variants: SourceVariant[]
    const used: CsvRow[] = []
    let optionCodes: string[] = []
    const labels = pairs(row.values.configurable_variation_labels)
    if (row.values.product_type === "configurable") {
      const definitions = splitList(row.values.configurable_variations, "|").map(pairs)
      if (!definitions.length) {
        throw new ValueError("The configurable product lists no variations")
      }
      if (definitions.length > MAX_VARIANTS) {
        throw new ValueError(`The product has more than ${MAX_VARIANTS} variations`)
      }
      const childSkus = definitions.map((definition) => definition.get("sku") ?? "")
      const repeated = childSkus.find((sku, index) => childSkus.indexOf(sku) !== index)
      if (repeated !== undefined) {
        throw new ValueError(`The variation "${shown(repeated)}" is listed twice`)
      }
      optionCodes = [...new Set(definitions.flatMap((definition) => [...definition.keys()].filter((key) => key !== "sku")))]
      if (optionCodes.length > MAX_OPTIONS) {
        throw new ValueError(`The product has more than ${MAX_OPTIONS} options`)
      }
      variants = definitions.map((definition) => {
        const sku = definition.get("sku") ?? ""
        const child = children.get(sku)
        if (!child) {
          throw new ValueError(`The variation "${shown(sku)}" has no row of its own in the file`)
        }
        used.push(child)
        return toVariant(
          child,
          title,
          Object.fromEntries(optionCodes.map((code) => [labelFor(code, labels), definition.get(code) ?? ""])),
          row,
        )
      })
    } else {
      variants = [toVariant(row, title, {})]
    }
    const resolved = resolveImages(imagesOf([row, ...used]), context.imageBaseUrl)
    const images = resolved.images
    const warnings = [...resolved.warnings, ...([row, ...used].some(({ values }) => values.weight) ? [UNKNOWN_WEIGHT_UNIT] : [])]
    const description = row.values.description || row.values.short_description
    return {
      kind: "product",
      rows: [...rowNumbers, ...used.map(({ row: number }) => number)].sort((a, b) => a - b),
      warnings,
      product: {
        handle,
        title,
        description: description ? htmlToText(description) : null,
        status: row.values.product_online === "2" ? "draft" : "published",
        options: optionCodes.map((code) => ({
          title: labelFor(code, labels),
          values: [...new Set(variants.map((variant) => variant.options[labelFor(code, labels)]))],
        })),
        variants,
        images,
        categories: categoriesOf(row.values.categories),
        tags: [],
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
  const products = rows.filter(({ values }) => !values.store_view_code)
  // Configurable rows can all point at the same children, so the variations are counted before any is built.
  const listed = products.reduce((total, { values }) => total + (values.configurable_variations.match(/\|/g)?.length ?? 0), 0)
  if (listed > MAX_ROWS) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `The file lists more than ${MAX_ROWS.toLocaleString("en")} variations; split it into smaller files`,
    )
  }
  const bySku = new Map(products.map((row) => [row.values.sku, row]))
  const childSkus = new Set(
    products
      .filter(({ values }) => values.product_type === "configurable")
      .flatMap(({ values }) => splitList(values.configurable_variations, "|").map((entry) => pairs(entry).get("sku") ?? "")),
  )
  return products
    .filter(({ values }) => !childSkus.has(values.sku))
    .map((row): ParsedProduct =>
      NOT_SOLD.has(row.values.product_type)
        ? {
            kind: "skip",
            rows: [row.row],
            handle: slugify(row.values.url_key || row.values.name),
            title: row.values.name,
            reason: `${row.values.product_type.replace(/^\w/, (letter) => letter.toUpperCase())} products aren't imported`,
          }
        : toProduct(row, bySku, context),
    )
}

export const magento: PlatformFormat = { platform: "magento", label: "Magento", fields, convert }
