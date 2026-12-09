import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, SourceVariant, ParsedProduct } from "../types"
import { MAX_VARIANTS } from "../check-product"
import { htmlToText, parseAmount, parseInteger, shown, slugify, splitEscaped, toGrams, UNKNOWN_WEIGHT_UNIT, ValueError } from "../values"

const ATTRIBUTE_SLOTS = [1, 2, 3, 4, 5]

const fields: FormatField[] = [
  { key: "id", label: "ID", level: "product", required: false, multiple: false, column: "ID", description: "Lets variations name their parent as id:NN." },
  { key: "type", label: "Type", level: "product", required: true, multiple: false, column: "Type", description: "simple, variable or variation; grouped and external are skipped." },
  { key: "sku", label: "SKU", level: "variant", required: false, multiple: false, column: "SKU", description: "Matches existing products on re-import." },
  { key: "name", label: "Name", level: "product", required: true, multiple: false, column: "Name", description: "" },
  { key: "handle", label: "Handle", level: "product", required: false, multiple: false, column: null, description: "Optional: map a slug or URL key column. Made from the name otherwise, so two products with one name collide." },
  { key: "published", label: "Published", level: "product", required: false, multiple: false, column: "Published", description: "1 is published." },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: "Description", description: "HTML is converted to text." },
  { key: "short_description", label: "Short description", level: "product", required: false, multiple: false, column: "Short description", description: "Used when there is no description." },
  { key: "stock", label: "Stock", level: "variant", required: false, multiple: false, column: "Stock", description: "Whole number. Turns on inventory tracking." },
  { key: "backorders", label: "Backorders allowed?", level: "variant", required: false, multiple: false, column: "Backorders allowed?", description: "1 or notify allows backorders." },
  { key: "regular_price", label: "Regular price", level: "variant", required: true, multiple: false, column: "Regular price", description: "Major units, dot as decimal separator." },
  { key: "sale_price", label: "Sale price", level: "variant", required: false, multiple: false, column: "Sale price", description: "Not imported: the regular price is. The row gets a warning." },
  { key: "weight", label: "Weight", level: "variant", required: false, multiple: false, column: null, description: "Converted to grams from the unit in the column name.", matches: /^weight\s*\(.+\)$/i },
  { key: "categories", label: "Categories", level: "product", required: false, multiple: true, column: "Categories", description: "Comma-separated, levels by >." },
  { key: "tags", label: "Tags", level: "product", required: false, multiple: true, column: "Tags", description: "Comma-separated." },
  { key: "images", label: "Images", level: "product", required: false, multiple: true, column: "Images", description: "Comma-separated URLs, the first is the thumbnail." },
  { key: "parent", label: "Parent", level: "variant", required: false, multiple: false, column: "Parent", description: "A variation's parent: its SKU or id:NN." },
  ...ATTRIBUTE_SLOTS.flatMap((slot): FormatField[] => [
    { key: `attribute_${slot}_name`, label: `Attribute ${slot} name`, level: "product", required: false, multiple: false, column: `Attribute ${slot} name`, description: "" },
    { key: `attribute_${slot}_values`, label: `Attribute ${slot} value(s)`, level: "variant", required: false, multiple: false, column: `Attribute ${slot} value(s)`, description: "" },
  ]),
]

const NOT_SOLD = new Set(["grouped", "external"])

const typesOf = (row: CsvRow) => new Set(row.values.type.toLowerCase().split(",").map((type) => type.trim()))

function attributes(row: CsvRow): Map<string, string> {
  const result = new Map<string, string>()
  for (const slot of ATTRIBUTE_SLOTS) {
    const name = row.values[`attribute_${slot}_name`]
    if (name) {
      result.set(name, row.values[`attribute_${slot}_values`])
    }
  }
  return result
}

function toVariant(row: CsvRow, fallback: CsvRow, title: string, options: Record<string, string>, weightUnit: string): SourceVariant {
  const price = parseAmount(row.values.regular_price || fallback.values.regular_price, "Regular price")
  if (price === null) {
    throw new ValueError("Regular price is missing")
  }
  // "parent" means the parent product manages the stock.
  const stock = row.values.stock.toLowerCase() === "parent" ? null : parseInteger(row.values.stock, "Stock")
  const backorders = (row.values.backorders || fallback.values.backorders).toLowerCase()
  return {
    title: Object.values(options).join(" / ") || title,
    sku: row.values.sku || null,
    barcode: null,
    options,
    price,
    sale_price: parseAmount(row.values.sale_price, "Sale price"),
    stock,
    manage_inventory: stock !== null,
    allow_backorder: backorders === "1" || backorders === "notify",
    weight: toGrams(parseAmount(row.values.weight || fallback.values.weight, "Weight"), weightUnit),
  }
}

function toProduct(parent: CsvRow, variations: CsvRow[], context: ConvertContext, weightUnit: string): ParsedProduct {
  const rows = [parent.row, ...variations.map(({ row }) => row)]
  const title = parent.values.name
  const handle = slugify(parent.values.handle || title)
  try {
    if (variations.length > MAX_VARIANTS) {
      throw new ValueError(`The product has more than ${MAX_VARIANTS} variations`)
    }
    // Only attributes the variations set become options; one left empty on every variation means "any value".
    const varying = [...attributes(parent).keys()].filter((name) =>
      variations.some((variation) => attributes(variation).get(name)),
    )
    for (const variation of variations) {
      const missing = varying.find((name) => !attributes(variation).get(name))
      if (missing) {
        throw new ValueError(`The variation on row ${variation.row} applies to any ${shown(missing)}, which can't be imported`)
      }
    }
    const variants = variations.length
      ? variations.map((variation) =>
          toVariant(
            variation,
            parent,
            title,
            Object.fromEntries(varying.map((name) => [name, attributes(variation).get(name) ?? ""])),
            weightUnit,
          ),
        )
      : [toVariant(parent, parent, title, {}, weightUnit)]
    const resolved = resolveImages(
      [parent, ...variations].flatMap((row) => splitEscaped(row.values.images)),
      context.imageBaseUrl,
    )
    const images = resolved.images
    const weightLost = toGrams(1, weightUnit) === null && [parent, ...variations].some(({ values }) => values.weight)
    const stockOnParent =
      variations.length > 0 &&
      Boolean(parent.values.stock) &&
      variations.every(({ values }) => !values.stock || values.stock.toLowerCase() === "parent")
    const warnings = [
      ...resolved.warnings,
      ...(weightLost ? [UNKNOWN_WEIGHT_UNIT] : []),
      ...(stockOnParent ? ["Stock was managed on the parent product, so the variations were imported without stock"] : []),
    ]
    const description = parent.values.description || parent.values.short_description
    return {
      kind: "product",
      rows,
      warnings,
      product: {
        handle,
        title,
        description: description ? htmlToText(description) : null,
        status: !parent.values.published || parent.values.published === "1" ? "published" : "draft",
        options: varying.map((name) => ({
          title: name,
          values: [...new Set(variants.map((variant) => variant.options[name]))],
        })),
        variants,
        images,
        categories: splitEscaped(parent.values.categories).map((path) => path.split(">").map((part) => part.trim())),
        tags: splitEscaped(parent.values.tags),
      },
    }
  } catch (error) {
    if (error instanceof ValueError) {
      return { kind: "error", rows, handle, title, reason: error.message }
    }
    throw error
  }
}

function unitOf(column: string | string[] | null | undefined): string {
  return typeof column === "string" ? (/^weight\s*\(([^()]{1,20})\)$/i.exec(column)?.[1] ?? "") : ""
}

function convert(rows: CsvRow[], context: ConvertContext): ParsedProduct[] {
  const weightUnit = unitOf(context.mapping.weight)
  const parents = rows.filter((row) => !typesOf(row).has("variation"))
  const byKey = new Map<string, CsvRow>()
  for (const parent of parents) {
    if (parent.values.sku) {
      byKey.set(parent.values.sku, parent)
    }
    if (parent.values.id) {
      byKey.set(`id:${parent.values.id}`, parent)
    }
  }
  const variationsOf = new Map<CsvRow, CsvRow[]>()
  const orphans: ParsedProduct[] = []
  for (const row of rows.filter((candidate) => typesOf(candidate).has("variation"))) {
    const parent = byKey.get(row.values.parent)
    const list = parent ? variationsOf.get(parent) : undefined
    if (list) {
      list.push(row)
    } else if (parent) {
      variationsOf.set(parent, [row])
    } else {
      orphans.push({
        kind: "error",
        rows: [row.row],
        handle: null,
        title: row.values.name,
        reason: `The variation's parent "${shown(row.values.parent)}" isn't in the file`,
      })
    }
  }
  return [
    ...parents.map((parent): ParsedProduct => {
      const type = [...typesOf(parent)].find((value) => NOT_SOLD.has(value))
      return type
        ? {
            kind: "skip",
            rows: [parent.row],
            handle: slugify(parent.values.handle || parent.values.name),
            title: parent.values.name,
            reason: `${type === "grouped" ? "Grouped" : "External"} products aren't imported`,
          }
        : toProduct(parent, variationsOf.get(parent) ?? [], context, weightUnit)
    }),
    ...orphans,
  ]
}

export const woocommerce: PlatformFormat = {
  platform: "woocommerce",
  label: "WooCommerce",
  fields,
  separators: { categories: ",", tags: ",", images: "," },
  convert,
}
