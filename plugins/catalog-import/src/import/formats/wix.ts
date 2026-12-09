import { groupRows } from "../group-rows"
import { resolveImages } from "../images"
import type { ConvertContext, CsvRow, FormatField, PlatformFormat, SourceVariant, ParsedProduct } from "../types"
import { MAX_VARIANTS } from "../check-product"
import { fromCompareAt, htmlToText, isTrue, parseAmount, parseInteger, shown, slugify, splitList, UNKNOWN_WEIGHT_UNIT, ValueError } from "../values"

const OPTION_SLOTS = [1, 2, 3, 4, 5, 6]

// Wix has two exports: the current one (handle, PRODUCT/VARIANT/MEDIA rows, productOptionChoicesN) and the older
// one (handleId, Product/Variant rows, productOptionDescriptionN, a surcharge on variants). Each field matches both.
const fields: FormatField[] = [
  { key: "handle", label: "Handle", level: "product", required: true, multiple: false, column: "handle", description: "Groups a product's rows.", matches: /^handleId$/i },
  { key: "field_type", label: "Field type", level: "product", required: true, multiple: false, column: "fieldType", description: "PRODUCT, VARIANT or MEDIA." },
  { key: "name", label: "Name", level: "product", required: true, multiple: false, column: "name", description: "" },
  { key: "slug", label: "Slug", level: "product", required: false, multiple: false, column: null, description: "Optional: map a slug or URL key column. Made from the name otherwise, so two products with one name collide." },
  { key: "description", label: "Description", level: "product", required: false, multiple: false, column: "plainDescription", description: "HTML is converted to text.", matches: /^description$/i },
  { key: "visible", label: "Visible", level: "product", required: false, multiple: false, column: "visible", description: "TRUE is published." },
  { key: "media", label: "Media", level: "product", required: false, multiple: false, column: "media", description: "Image URLs separated by ;.", matches: /^productImageUrl$/i },
  { key: "collection", label: "Collections", level: "product", required: false, multiple: false, column: "collection", description: "Separated by ;." },
  { key: "price", label: "Price", level: "variant", required: true, multiple: false, column: "price", description: "Major units, dot as decimal separator." },
  { key: "surcharge", label: "Surcharge", level: "variant", required: false, multiple: false, column: "surcharge", description: "Older exports: added to the product price for a variant." },
  { key: "discount", label: "Discount", level: "product", required: false, multiple: false, column: "discountValue", description: "Older exports. Not imported; the row gets a warning." },
  { key: "strikethrough_price", label: "Strikethrough price", level: "variant", required: false, multiple: false, column: "strikethroughPrice", description: "When higher than the price, it is the regular price and is imported." },
  { key: "inventory", label: "Inventory", level: "variant", required: false, multiple: false, column: "inventory", description: "A number, or IN_STOCK / OUT_OF_STOCK." },
  { key: "sku", label: "SKU", level: "variant", required: false, multiple: false, column: "sku", description: "Matches existing products on re-import." },
  { key: "barcode", label: "Barcode", level: "variant", required: false, multiple: false, column: "barcode", description: "" },
  { key: "weight", label: "Weight", level: "variant", required: false, multiple: false, column: "weight", description: "Not imported: the export doesn't say its unit." },
  ...OPTION_SLOTS.flatMap((slot): FormatField[] => [
    { key: `option_${slot}_name`, label: `Option ${slot} name`, level: "product", required: false, multiple: false, column: `productOptionName${slot}`, description: "" },
    { key: `option_${slot}_value`, label: `Option ${slot} choices`, level: "variant", required: false, multiple: false, column: `productOptionChoices${slot}`, description: "Choices separated by ;. A swatch is #hex:name.", matches: new RegExp(`^productOptionDescription${slot}$`, "i") },
  ]),
]

// A colour swatch is written "#800080:purple" or "rgb(255,121,0):Orange"; the name is what a buyer sees.
const SWATCH = /^(#[0-9a-f]{3,8}|rgba?\([^)]*\)):/i
const choice = (value: string) => value.replace(SWATCH, "").trim()

// Wix exports its own media (uploads, stock and Unsplash images) as file ids, served from its media CDN.
const mediaUrl = (value: string) =>
  /^(https?:)?\/\//i.test(value) ? value : `https://static.wixstatic.com/media/${value.replace(/^\/+/, "")}`

// Older exports repeat one SKU on every variant. Each gets that SKU plus its options, which stays the same on
// re-import, so SKU matching still works.
function separateSharedSkus(variants: SourceVariant[]): { variants: SourceVariant[]; warnings: string[] } {
  const skus = variants.map(({ sku }) => sku).filter((sku): sku is string => Boolean(sku))
  const shared = skus.length > 1 && new Set(skus).size === 1 ? skus[0] : null
  if (!shared) {
    return { variants, warnings: [] }
  }
  return {
    variants: variants.map((variant) => ({
      ...variant,
      sku: [shared, slugify(Object.values(variant.options).join(" "))].filter(Boolean).join("-"),
    })),
    warnings: [`The variants shared the SKU "${shown(shared)}"; each got it followed by its options`],
  }
}

function stockOf(value: string): { stock: number | null; manage: boolean } {
  const normalized = value.toUpperCase().replace(/[^A-Z]/g, "")
  if (normalized === "INSTOCK" || !value) {
    return { stock: null, manage: false }
  }
  if (normalized === "OUTOFSTOCK") {
    return { stock: 0, manage: true }
  }
  const stock = parseInteger(value, "Inventory")
  return { stock, manage: stock !== null }
}

function toVariant(
  row: CsvRow,
  product: CsvRow,
  options: { slot: number; title: string }[],
  title: string,
): SourceVariant {
  const own = parseAmount(row.values.price, "Price")
  const base = parseAmount(product.values.price, "Price")
  const surcharge = parseAmount(row.values.surcharge, "Surcharge") ?? 0
  const price = own ?? (base === null ? null : Math.round((base + surcharge) * 10000) / 10000)
  if (price === null) {
    throw new ValueError("Price is missing")
  }
  const optionValues = Object.fromEntries(
    options.map(({ slot, title: optionTitle }) => [optionTitle, choice(row.values[`option_${slot}_value`])]),
  )
  const { stock, manage } = stockOf(row.values.inventory)
  return {
    title: Object.values(optionValues).join(" / ") || title,
    sku: row.values.sku || null,
    barcode: row.values.barcode || null,
    options: optionValues,
    ...fromCompareAt(price, parseAmount(row.values.strikethrough_price, "Strikethrough price")),
    stock,
    manage_inventory: manage,
    allow_backorder: false,
    weight: null,
  }
}

function toProduct(rows: CsvRow[], context: ConvertContext): ParsedProduct {
  const rowNumbers = rows.map(({ row }) => row)
  const type = (row: CsvRow) => row.values.field_type.toUpperCase()
  const product = rows.find((row) => type(row) === "PRODUCT")
  if (!product) {
    return { kind: "error", rows: rowNumbers, handle: null, title: null, reason: "The rows have no PRODUCT row" }
  }
  const title = product.values.name
  const handle = slugify(product.values.slug || title)
  try {
    const options = OPTION_SLOTS.map((slot) => ({ slot, title: product.values[`option_${slot}_name`] })).filter(
      ({ title: optionTitle }) => Boolean(optionTitle),
    )
    const variantRows = rows.filter((row) => type(row) === "VARIANT")
    if (variantRows.length > MAX_VARIANTS) {
      throw new ValueError(`The product has more than ${MAX_VARIANTS} variants`)
    }
    const separated = separateSharedSkus(
      variantRows.length
        ? variantRows.map((row) => toVariant(row, product, options, title))
        : [toVariant(product, product, [], title)],
    )
    const variants = separated.variants
    const media = rows
      .filter((row) => type(row) === "PRODUCT" || type(row) === "MEDIA")
      .flatMap((row) => splitList(row.values.media, ";").map(mediaUrl))
    const resolved = resolveImages(media, context.imageBaseUrl)
    const images = resolved.images
    const warnings = [
      ...separated.warnings,
      ...(Number(product.values.discount) > 0
        ? ["On sale: the regular price was imported, not the discount; set up a price list for the sale"]
        : []),
      ...resolved.warnings,
      ...(rows.some(({ values }) => values.weight) ? [UNKNOWN_WEIGHT_UNIT] : []),
    ]
    return {
      kind: "product",
      rows: rowNumbers,
      warnings,
      product: {
        handle,
        title,
        description: product.values.description ? htmlToText(product.values.description) : null,
        status: !product.values.visible || isTrue(product.values.visible) ? "published" : "draft",
        options: variantRows.length
          ? options.map(({ title: optionTitle }) => ({
              title: optionTitle,
              values: [...new Set(variants.map((variant) => variant.options[optionTitle]))],
            }))
          : [],
        variants,
        images,
        categories: splitList(product.values.collection, ";").map((name) => [name]),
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
  return [...groupRows(rows, ({ values }) => values.handle).values()].map((group) => toProduct(group, context))
}

export const wix: PlatformFormat = { platform: "wix", label: "Wix", fields, convert }
