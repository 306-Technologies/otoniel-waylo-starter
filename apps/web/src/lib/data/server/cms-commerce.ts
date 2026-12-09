import "@tanstack/react-start/server-only"

import { mapImage } from "@/lib/cms/map"
import type {
  CategoryGridBlock,
  CmsBlock,
  CmsImage,
  ProductRailBlock,
  QuickOrderBlock,
} from "@/lib/cms/types"
import { listCategories } from "@/lib/data/server/categories"
import { readCatalogCategories } from "@/lib/data/server/cms-catalog"
import { getCollectionByHandle } from "@/lib/data/server/collections"
import { listProducts } from "@/lib/data/server/products"
import type { HttpTypes } from "@medusajs/types"

// Blocks reference Medusa by handle and never store product data (ADR 0017). Products are
// fetched per request, in the visitor's region and with their company's prices, through the
// same calls the store pages use.

/** A category as the grid shows it. Image and count are null when they can't be read. */
export type GridCategory = {
  id: string
  name: string
  handle: string
  /** The editor's image on the CMS category. */
  image: CmsImage | null
  /** The featured image set on the category in the admin (`metadata.featured_image`). */
  featuredImage: string | null
  /** Products the buyer can see in this category and its subcategories. */
  productCount: number | null
}

export type CommerceData = {
  products: Record<string, HttpTypes.StoreProduct[]>
  categories: Record<string, GridCategory[]>
  /** Top-level categories in the store, for the grid's "All categories" link. */
  categoryTotal: number | null
  /** The quick order block's product with every variant, priced for the buyer. */
  quickOrders: Record<string, HttpTypes.StoreProduct>
}

// Every variant, with the buyer's price, stock and option values, and the product's images.
const QUICK_ORDER_FIELDS = [
  "*variants.calculated_price",
  "*variants.options",
  "+variants.inventory_quantity",
  "+variants.manage_inventory",
  "+variants.allow_backorder",
  "*options",
  "*options.values",
  "*images",
].join(",")

const quickOrderProduct = async (
  block: QuickOrderBlock,
  countryCode: string
): Promise<HttpTypes.StoreProduct | null> => {
  const queryParams: HttpTypes.FindParams &
    HttpTypes.StoreProductParams & { handle: string[] } = {
    handle: [block.productHandle],
    limit: 1,
    fields: QUICK_ORDER_FIELDS,
  }
  const { response } = await listProducts({ countryCode, queryParams })
  return response.products[0] ?? null
}

const CATEGORY_FIELDS = "id,name,handle,parent_category_id,metadata"

// The admin's category widget stores the image's URL in `metadata.featured_image`. Metadata is
// free-form, so only an absolute http(s) URL is used.
const featuredImageOf = (category: HttpTypes.StoreProductCategory) => {
  const value = category.metadata?.featured_image
  if (typeof value !== "string") return null
  try {
    const url = new URL(value)
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null
  } catch {
    return null
  }
}

// Rail cards add to the cart from the card, so they need each variant's stock rules.
const RAIL_FIELDS = [
  "*variants.calculated_price",
  "*variants.options",
  "+variants.inventory_quantity",
  "+variants.manage_inventory",
  "+variants.allow_backorder",
].join(",")

const railProducts = async (
  block: ProductRailBlock,
  countryCode: string
): Promise<HttpTypes.StoreProduct[]> => {
  const { source, limit } = block
  let query: HttpTypes.StoreProductParams & {
    collection_id?: string[]
    category_id?: string[]
    handle?: string[]
  }
  if (source.kind === "collection") {
    const collection = await getCollectionByHandle(source.handle)
    if (!collection) return []
    query = { collection_id: [collection.id] }
  } else if (source.kind === "category") {
    // Only the id is needed, so the category's own product list isn't fetched.
    const [category] = await listCategories({
      fields: "id",
      handle: [source.handle],
      limit: 1,
    })
    if (!category) return []
    query = { category_id: [category.id] }
  } else {
    query = { handle: source.handles }
  }

  const { response } = await listProducts({
    countryCode,
    // Hand-picked: fetch every handle, then keep the editor's order and cut to the limit.
    queryParams: {
      ...query,
      limit: source.kind === "products" ? source.handles.length : limit,
      fields: RAIL_FIELDS,
    },
  })
  if (source.kind !== "products") return response.products.slice(0, limit)

  // Hand-picked products keep the editor's order. Handles that no longer exist are skipped.
  const byHandle = new Map(response.products.map((p) => [p.handle, p]))
  return source.handles
    .map((handle) => byHandle.get(handle))
    .filter((product): product is HttpTypes.StoreProduct => Boolean(product))
    .slice(0, limit)
}

const topLevelOf = (all: HttpTypes.StoreProductCategory[]) =>
  all.filter((category) => !category.parent_category_id)

// The category and every category below it, from the full list.
const withDescendants = (
  id: string,
  all: HttpTypes.StoreProductCategory[]
): string[] => {
  const ids = [id]
  for (let i = 0; i < ids.length; i++) {
    for (const category of all) {
      if (
        category.parent_category_id === ids[i] &&
        !ids.includes(category.id)
      ) {
        ids.push(category.id)
      }
    }
  }
  return ids
}

const gridCategories = async (
  block: CategoryGridBlock,
  allCategories: () => Promise<HttpTypes.StoreProductCategory[]>
): Promise<HttpTypes.StoreProductCategory[]> => {
  if (!block.handles.length) return topLevelOf(await allCategories())
  const found = await listCategories({
    fields: CATEGORY_FIELDS,
    handle: block.handles,
    limit: block.handles.length,
  })
  const byHandle = new Map(found.map((category) => [category.handle, category]))
  return block.handles
    .map((handle) => byHandle.get(handle))
    .filter((category): category is HttpTypes.StoreProductCategory =>
      Boolean(category)
    )
}

// Medusa's count for the category and its subcategories (a product in several counts once),
// through the buyer's own product listing so it only counts what they can see. A failed count
// is left out rather than failing the grid.
const productCount = async (
  categoryIds: string[],
  countryCode: string
): Promise<number | null> => {
  const queryParams: HttpTypes.FindParams &
    HttpTypes.StoreProductParams & {
      category_id: string[]
    } = { category_id: categoryIds, limit: 1, fields: "id" }
  try {
    const { response } = await listProducts({ countryCode, queryParams })
    return response.count
  } catch {
    return null
  }
}

const withContent = async (
  categories: HttpTypes.StoreProductCategory[],
  all: HttpTypes.StoreProductCategory[],
  countryCode: string
): Promise<GridCategory[]> => {
  // Only ids Medusa just returned for this buyer are looked up in the CMS (catalog contract).
  const [docs, counts] = await Promise.all([
    readCatalogCategories(categories.map((category) => category.id)),
    Promise.all(
      categories.map((category) =>
        productCount(withDescendants(category.id, all), countryCode)
      )
    ),
  ])
  const options = {
    mediaOrigin: process.env.CMS_MEDIA_URL,
    production: process.env.NODE_ENV === "production",
  }
  return categories.map((category, index) => ({
    id: category.id,
    name: category.name,
    handle: category.handle,
    image: mapImage(docs.get(category.id)?.image, options),
    featuredImage: featuredImageOf(category),
    productCount: counts[index],
  }))
}

/** Products and categories for every block that needs them. A failed lookup renders nothing. */
export async function resolveCommerce(
  blocks: CmsBlock[],
  countryCode: string
): Promise<CommerceData> {
  const data: CommerceData = {
    products: {},
    categories: {},
    categoryTotal: null,
    quickOrders: {},
  }
  // Every category, read once per page: grids showing all of them, subcategory counts and the
  // "All categories" total share it.
  let all: Promise<HttpTypes.StoreProductCategory[]> | undefined
  const allCategories = () =>
    (all ??= listCategories({ fields: CATEGORY_FIELDS, limit: 100 }))
  const grids = blocks.some((block) => block.type === "categoryGrid")

  await Promise.all(
    blocks.map(async (block) => {
      try {
        if (block.type === "quickOrder") {
          const product = await quickOrderProduct(block, countryCode)
          if (product) data.quickOrders[block.id] = product
        } else if (block.type === "productRail") {
          data.products[block.id] = await railProducts(block, countryCode)
        } else if (block.type === "categoryGrid") {
          data.categories[block.id] = await withContent(
            await gridCategories(block, allCategories),
            // Without the full list, counts cover the category alone.
            await allCategories().catch(() => []),
            countryCode
          )
        }
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.warn(`CMS block ${block.id} lookup failed:`, error)
        }
      }
    })
  )
  if (grids) {
    data.categoryTotal = await allCategories()
      .then((categories) => topLevelOf(categories).length)
      .catch(() => null)
  }
  return data
}
