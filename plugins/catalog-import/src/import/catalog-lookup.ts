import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type { CatalogLookup } from "./plan"
import type { ParsedProduct } from "./types"

const CHUNK = 500

const VariantRows = z.array(z.object({ sku: z.string().nullable(), product_id: z.string().nullable() }))
const ProductRows = z.array(z.object({ id: z.string(), handle: z.string() }))

function chunks<T>(values: T[]): T[][] {
  const result: T[][] = []
  for (let start = 0; start < values.length; start += CHUNK) {
    result.push(values.slice(start, start + CHUNK))
  }
  return result
}

export async function lookUpCatalog(container: MedusaContainer, products: ParsedProduct[]): Promise<CatalogLookup> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const parsed = products.flatMap((entry) => (entry.kind === "product" ? [entry.product] : []))
  const skus = [...new Set(parsed.flatMap(({ variants }) => variants.flatMap(({ sku }) => (sku ? [sku] : []))))]
  const handles = [...new Set(parsed.map(({ handle }) => handle))]

  const productIdBySku = new Map<string, string>()
  for (const batch of chunks(skus)) {
    const { data } = await query.graph({ entity: "product_variant", fields: ["sku", "product_id"], filters: { sku: batch } })
    for (const { sku, product_id } of VariantRows.parse(data)) {
      if (sku && product_id) {
        productIdBySku.set(sku, product_id)
      }
    }
  }

  const productIdByHandle = new Map<string, string>()
  for (const batch of chunks(handles)) {
    const { data } = await query.graph({ entity: "product", fields: ["id", "handle"], filters: { handle: batch } })
    for (const { id, handle } of ProductRows.parse(data)) {
      productIdByHandle.set(handle, id)
    }
  }

  return { productIdBySku, productIdByHandle }
}
