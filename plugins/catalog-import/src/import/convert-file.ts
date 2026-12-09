import { MedusaError } from "@medusajs/framework/utils"
import type { ImportPlatform } from "@waylo-commerce/types"
import { checkProduct } from "./check-product"
import { readCsv } from "./csv"
import { FORMATS } from "./formats"
import { mapRows, resolveMapping } from "./mapping"
import type { PlatformFormat, Mapping, ParsedProduct } from "./types"
import { shown } from "./values"

export const MAX_PRODUCTS = 10_000
export const MAX_IMAGES = 50

function errorFor(parsed: ParsedProduct & { kind: "product" }, reason: string): ParsedProduct {
  return {
    kind: "error",
    rows: parsed.rows,
    handle: parsed.product.handle,
    title: parsed.product.title,
    reason,
  }
}

function refuseSharedHandles(products: ParsedProduct[]): ParsedProduct[] {
  const rowsByHandle = new Map<string, number[]>()
  for (const parsed of products) {
    if (parsed.kind === "product") {
      const firstRows = rowsByHandle.get(parsed.product.handle)
      if (firstRows) {
        firstRows.push(parsed.rows[0])
      } else {
        rowsByHandle.set(parsed.product.handle, [parsed.rows[0]])
      }
    }
  }
  return products.map((parsed) => {
    if (parsed.kind !== "product") {
      return parsed
    }
    const shared = others(rowsByHandle.get(parsed.product.handle) ?? [], parsed.rows[0])
    return shared ? errorFor(parsed, `The handle "${shown(parsed.product.handle)}" is also made by row ${shared}`) : parsed
  })
}

function others(rows: number[], own: number): string | null {
  const rest = rows.filter((row) => row !== own)
  if (!rest.length) {
    return null
  }
  const more = rest.length > 3 ? ` and ${rest.length - 3} more` : ""
  return `${rest.slice(0, 3).join(", ")}${more}`
}

// Like handles, a SKU two products claim fails both, so the file's row order never decides which one wins.
function refuseSharedSkus(products: ParsedProduct[]): ParsedProduct[] {
  const rowsBySku = new Map<string, number[]>()
  for (const parsed of products) {
    if (parsed.kind === "product") {
      for (const sku of new Set(parsed.product.variants.flatMap(({ sku: value }) => (value ? [value] : [])))) {
        const rows = rowsBySku.get(sku)
        if (rows) {
          rows.push(parsed.rows[0])
        } else {
          rowsBySku.set(sku, [parsed.rows[0]])
        }
      }
    }
  }
  return products.map((parsed) => {
    if (parsed.kind !== "product") {
      return parsed
    }
    for (const { sku } of parsed.product.variants) {
      const shared = sku ? others(rowsBySku.get(sku) ?? [], parsed.rows[0]) : null
      if (sku && shared) {
        return errorFor(parsed, `The SKU "${shown(sku)}" is also used by the product on row ${shared}`)
      }
    }
    return parsed
  })
}

export function formatFor(platform: ImportPlatform): PlatformFormat {
  const format = FORMATS[platform]
  if (!format) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Importing from ${platform} isn't available yet`)
  }
  return format
}

export type ConvertedFile = {
  columns: string[]
  mapping: Mapping
  missing: string[]
  products: ParsedProduct[]
}

export function convertFile(
  platform: ImportPlatform,
  bytes: Buffer,
  requested?: Mapping,
  options: { strict: boolean; imageBaseUrl?: string | null } = { strict: true },
): ConvertedFile {
  const format = formatFor(platform)
  const file = readCsv(bytes)
  const { mapping, missing } = resolveMapping(format, file.headers, requested, { strict: options.strict })
  if (missing.length) {
    return { columns: file.headers, mapping, missing, products: [] }
  }

  const products = format.convert(mapRows(file, mapping, format.separators), { imageBaseUrl: options.imageBaseUrl ?? null, mapping })
  if (products.length > MAX_PRODUCTS) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `The file has ${products.length} products; split it into files of up to ${MAX_PRODUCTS}`,
    )
  }

  const checked = products.map((parsed): ParsedProduct => {
    if (parsed.kind !== "product") {
      return parsed
    }
    const problem = checkProduct(parsed.product)
    if (problem) {
      return errorFor(parsed, problem)
    }
    // Each image is a download during the run, so a product brings at most MAX_IMAGES.
    return parsed.product.images.length > MAX_IMAGES
      ? {
          ...parsed,
          product: { ...parsed.product, images: parsed.product.images.slice(0, MAX_IMAGES) },
          warnings: [...parsed.warnings, `Only the first ${MAX_IMAGES} of ${parsed.product.images.length} images are imported`],
        }
      : parsed
  })

  return { columns: file.headers, mapping, missing, products: refuseSharedSkus(refuseSharedHandles(checked)) }
}
