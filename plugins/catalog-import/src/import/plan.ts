import type { ImportCounts, ImportProductAction } from "@waylo-commerce/types"
import type { Preview, PreviewRow } from "../modules/catalog-import/types"
import type { ConvertedFile } from "./convert-file"
import type { SourceProduct, ParsedProduct } from "./types"

export type CatalogLookup = {
  productIdBySku: Map<string, string>
  productIdByHandle: Map<string, string>
}

export type Plan = { action: ImportProductAction; product_id: string | null; reason: string | null }

export function planProduct(product: SourceProduct, lookup: CatalogLookup): Plan {
  const skus = product.variants.flatMap(({ sku }) => (sku ? [sku] : []))
  const matched = [...new Set(skus.flatMap((sku) => lookup.productIdBySku.get(sku) ?? []))]
  if (matched.length > 1) {
    return { action: "error", product_id: null, reason: `The SKUs belong to ${matched.length} different products` }
  }
  if (matched.length === 1) {
    return { action: "update", product_id: matched[0], reason: null }
  }
  const byHandle = lookup.productIdByHandle.get(product.handle) ?? null
  if (!skus.length && byHandle) {
    return { action: "update", product_id: byHandle, reason: null }
  }
  if (byHandle) {
    return {
      action: "error",
      product_id: null,
      reason: `Another product already uses the handle "${product.handle}"`,
    }
  }
  return { action: "create", product_id: null, reason: null }
}

function warningsFor(product: SourceProduct, parsed: string[]): string[] {
  return product.variants.some(({ sale_price }) => sale_price !== null)
    ? [...parsed, "On sale: the regular price was imported, not the sale price; set up a price list for the sale"]
    : parsed
}

function toRow(parsed: ParsedProduct, position: number, lookup: CatalogLookup): PreviewRow {
  if (parsed.kind !== "product") {
    return {
      position,
      rows: parsed.rows,
      handle: parsed.handle,
      title: parsed.title,
      skus: [],
      variant_count: 0,
      price_range: null,
      image_count: 0,
      categories: [],
      action: parsed.kind,
      reason: parsed.reason,
      product_id: null,
      warnings: [],
      data: null,
    }
  }
  const { product } = parsed
  return {
    position,
    rows: parsed.rows,
    handle: product.handle,
    title: product.title,
    skus: product.variants.flatMap(({ sku }) => (sku ? [sku] : [])),
    variant_count: product.variants.length,
    price_range: product.variants.reduce(
      (range, { price }) => ({ min: Math.min(range.min, price), max: Math.max(range.max, price) }),
      { min: Infinity, max: -Infinity },
    ),
    image_count: product.images.length,
    categories: product.categories,
    ...planProduct(product, lookup),
    warnings: warningsFor(product, parsed.warnings),
    data: product,
  }
}

export function buildPreview(converted: ConvertedFile, lookup: CatalogLookup): Preview {
  const rows = converted.products.map((parsed, position) => toRow(parsed, position, lookup))
  const counts: ImportCounts = {
    total: rows.length,
    create: 0,
    update: 0,
    skip: 0,
    error: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
  }
  for (const { action } of rows) {
    counts[action] += 1
  }
  return {
    status: converted.missing.length ? "mapping" : "previewed",
    columns: converted.columns,
    mapping: converted.mapping,
    missing_fields: converted.missing,
    counts,
    rows,
  }
}
