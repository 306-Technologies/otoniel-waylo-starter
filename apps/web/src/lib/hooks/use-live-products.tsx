import { getProductsById } from "@/lib/data/products"
import type { HttpTypes } from "@medusajs/types"
import { useEffect, useState } from "react"

type LiveProducts = Map<string, HttpTypes.StoreProduct>

// Search hits only identify products. What a buyer pays and what is in stock
// depend on their region, group and price lists, so both are read from
// `/store/products` when the hits arrive (ADR 0021).
export const useLiveProducts = (
  ids: string[],
  regionId: string | undefined,
): LiveProducts => {
  const [loaded, setLoaded] = useState<{
    regionId: string
    products: LiveProducts
  } | null>(null)
  const products =
    loaded && loaded.regionId === regionId ? loaded.products : null
  // Only ids not loaded yet, so the next page of infinite hits doesn't
  // re-fetch the ones above it.
  const missing = ids.filter((id) => !products?.has(id)).join(",")

  useEffect(() => {
    if (!regionId || !missing) {
      return
    }

    let current = true
    getProductsById({ ids: missing.split(","), regionId })
      .then((fetched) => {
        if (!current) {
          return
        }
        setLoaded((previous) => {
          const merged = new Map(
            previous?.regionId === regionId ? previous.products : [],
          )
          fetched.forEach((product) => merged.set(product.id, product))
          return { regionId, products: merged }
        })
      })
      .catch((error: unknown) => {
        console.error("Couldn't load live prices for search hits", error)
      })

    return () => {
      current = false
    }
  }, [missing, regionId])

  // A hit not in the map yet renders without price or stock rather than the
  // indexed price.
  return products ?? new Map()
}
