import { OPTION_SLOTS, optionFields } from "../fields"
import { groupRows } from "../group-rows"
import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, SourceVariant, ParsedProduct } from "../types"
import { fromCompareAt, htmlToText, isTrue, parseAmount, parseInteger, splitList, ValueError } from "../values"

const fields: FormatField[] = [
  { key: "handle", label: "Handle", level: "product", required: true, multiple: false, column: "Handle", description: "Groups the rows of one product." },
  { key: "title", label: "Title", level: "product", required: true, multiple: false, column: "Title", description: "" },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: "Body (HTML)", description: "HTML is converted to text." },
  { key: "status", label: "Status", level: "product", required: false, multiple: false, column: "Status", description: "active, draft or archived." },
  { key: "published", label: "Published", level: "product", required: false, multiple: false, column: "Published", description: "Used when there is no Status." },
  { key: "category", label: "Product category", level: "product", required: false, multiple: false, column: "Product Category", description: "A path such as Apparel > Shirts." },
  { key: "tags", label: "Tags", level: "product", required: false, multiple: true, column: "Tags", description: "Comma-separated." },
  { key: "gift_card", label: "Gift card", level: "product", required: false, multiple: false, column: "Gift Card", description: "Gift cards are skipped." },
  ...optionFields((slot, part) => `Option${slot} ${part}`),
  { key: "sku", label: "SKU", level: "variant", required: false, multiple: false, column: "Variant SKU", description: "Matches existing products on re-import." },
  { key: "barcode", label: "Barcode", level: "variant", required: false, multiple: false, column: "Variant Barcode", description: "" },
  { key: "price", label: "Price", level: "variant", required: true, multiple: false, column: "Variant Price", description: "The price buyers pay. Major units, dot as decimal separator." },
  { key: "compare_at_price", label: "Compare-at price", level: "variant", required: false, multiple: false, column: "Variant Compare At Price", description: "When higher than Price, it is the regular price and is imported; the sale gets a warning." },
  { key: "stock", label: "Stock", level: "variant", required: false, multiple: false, column: "Variant Inventory Qty", description: "Whole number." },
  { key: "inventory_tracker", label: "Inventory tracker", level: "variant", required: false, multiple: false, column: "Variant Inventory Tracker", description: "shopify turns on inventory tracking." },
  { key: "inventory_policy", label: "Inventory policy", level: "variant", required: false, multiple: false, column: "Variant Inventory Policy", description: "continue allows backorders." },
  { key: "weight", label: "Weight (g)", level: "variant", required: false, multiple: false, column: "Variant Grams", description: "Grams." },
  { key: "image", label: "Image", level: "product", required: false, multiple: false, column: "Image Src", description: "One image URL per row." },
  { key: "image_position", label: "Image position", level: "product", required: false, multiple: false, column: "Image Position", description: "" },
  { key: "variant_image", label: "Variant image", level: "variant", required: false, multiple: false, column: "Variant Image", description: "" },
]

function isVariantRow({ values }: CsvRow): boolean {
  return Boolean(values.price || values.sku || values.option_1_value)
}

function toVariant({ values }: CsvRow, options: { slot: number; title: string }[], productTitle: string): SourceVariant {
  const price = parseAmount(values.price, "Price")
  if (price === null) {
    throw new ValueError("Price is missing")
  }
  const optionValues = Object.fromEntries(options.map(({ slot, title }) => [title, values[`option_${slot}_value`]]))
  return {
    title: Object.values(optionValues).join(" / ") || productTitle,
    sku: values.sku || null,
    barcode: values.barcode || null,
    options: optionValues,
    ...fromCompareAt(price, parseAmount(values.compare_at_price, "Compare-at price")),
    stock: parseInteger(values.stock, "Stock"),
    manage_inventory: values.inventory_tracker === "shopify",
    allow_backorder: values.inventory_policy === "continue",
    weight: parseAmount(values.weight, "Weight"),
  }
}

function images(rows: CsvRow[]): string[] {
  const positioned = rows
    .filter(({ values }) => values.image)
    .map(({ values }, index) => ({
      url: values.image,
      position: Number(values.image_position) || Number.MAX_SAFE_INTEGER,
      index,
    }))
    .sort((a, b) => a.position - b.position || a.index - b.index)
    .map(({ url }) => url)
  const variantImages = rows.map(({ values }) => values.variant_image).filter(Boolean)
  return [...new Set([...positioned, ...variantImages])]
}

function status(values: Record<string, string>): "published" | "draft" {
  if (values.status) {
    return values.status.toLowerCase() === "active" ? "published" : "draft"
  }
  return !values.published || isTrue(values.published) ? "published" : "draft"
}

function toProduct(handle: string, rows: CsvRow[], context: ConvertContext): ParsedProduct {
  const rowNumbers = rows.map(({ row }) => row)
  const first = rows.find(({ values }) => values.title)?.values ?? rows[0].values
  const title = first.title

  if (isTrue(first.gift_card)) {
    return { kind: "skip", rows: rowNumbers, handle, title, reason: "Gift cards aren't imported" }
  }

  const options = OPTION_SLOTS.map((slot) => ({ slot, title: first[`option_${slot}_name`] })).filter(
    ({ slot, title: optionTitle }) =>
      optionTitle && !(optionTitle === "Title" && first[`option_${slot}_value`] === "Default Title"),
  )

  try {
    const variants = rows.filter(isVariantRow).map((row) => toVariant(row, options, title))
    const { images: imageUrls, warnings } = resolveImages(images(rows), context.imageBaseUrl)
    return {
      kind: "product",
      rows: rowNumbers,
      warnings,
      product: {
        handle,
        title,
        description: first.description ? htmlToText(first.description) : null,
        status: status(first),
        options: options.map(({ title: optionTitle }) => ({
          title: optionTitle,
          values: [...new Set(variants.map((variant) => variant.options[optionTitle]))],
        })),
        variants,
        images: imageUrls,
        categories: first.category ? [splitList(first.category, ">")] : [],
        tags: splitList(first.tags),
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
  return [...groupRows(rows, ({ values }) => values.handle)].map(([handle, group]) =>
    handle
      ? toProduct(handle, group, context)
      : { kind: "error", rows: group.map(({ row }) => row), handle: null, title: null, reason: "The row has no handle" },
  )
}

export const shopify: PlatformFormat = {
  platform: "shopify",
  label: "Shopify",
  fields,
  separators: { tags: "," },
  convert,
}
