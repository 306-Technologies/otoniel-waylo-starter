import {
  createInstantSearchAdapter,
  type MedusaSdkLike,
} from "@medusajs/instantsearch-adapter"

import { searchStore } from "@/lib/data/search"

export const PRODUCT_INDEX_NAME = "product"

/**
 * The currencies the product index holds prices in, one field set each. Keep in
 * sync with `PRICE_CURRENCIES` in the backend's `src/search/helpers/pricing.ts`.
 */
export const SEARCH_PRICE_CURRENCIES = ["eur", "usd"]

export type PriceField =
  | "min_price"
  | "max_price"
  | "original_price"
  | "on_sale"

/**
 * The indexed currency to read prices in for a region. A region whose currency
 * the index doesn't hold falls back to the first one, so the listing still
 * shows a price rather than none.
 */
export const indexedCurrency = (currencyCode: string) => {
  const code = currencyCode.toLowerCase()
  return SEARCH_PRICE_CURRENCIES.includes(code)
    ? code
    : SEARCH_PRICE_CURRENCIES[0]
}

export const priceAttribute = (field: PriceField, currencyCode: string) =>
  `${field}_${indexedCurrency(currencyCode)}`

type AdapterOptions = Parameters<typeof createInstantSearchAdapter>[0]

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const sessionSdk: MedusaSdkLike = {
  client: {
    fetch: (_path, init) => searchStore(isRecord(init?.body) ? init.body : {}),
  },
}

const createClient = (
  filters?: NonNullable<AdapterOptions["additionalSearchParameters"]>["filters"]
) =>
  createInstantSearchAdapter({
    sdk: sessionSdk,
    path: "/store/search",
    // Range widgets read `facets_stats`, which the adapter only produces for
    // fields listed here. The price fields are declared with a `stats` facet on
    // the index, which is what makes the stats available at all.
    numericAttributes: SEARCH_PRICE_CURRENCIES.flatMap((currency) => [
      `min_price_${currency}`,
      `max_price_${currency}`,
    ]),
    additionalSearchParameters: {
      filters,
      search_options: {
        // Numbered pagination renders a last page number, so the total has to be
        // a real count rather than the provider's estimate — an estimate makes
        // the last page shift as the customer moves through the list.
        count: "exact",
      },
    },
  }).searchClient

export const searchClient = createClient()

/**
 * A client that only ever searches inside the given categories (a category page and its
 * subcategories). The scope is a fixed filter the adapter ANDs with the buyer's own
 * refinements, so clearing every filter keeps it. The index holds category names.
 */
export const createCategorySearchClient = (categoryNames: string[]) =>
  createClient({ category: { $in: categoryNames } })
