import type { SearchTypes } from "@medusajs/framework/types"

export const productIndex = (
  overrides: Partial<SearchTypes.ResolvedSearchIndexDefinition> = {},
): SearchTypes.ResolvedSearchIndexDefinition => ({
  name: "product",
  entity: "product",
  primary_key: "id",
  provider: "typesense",
  physical_name: "waylo_commerce_acme_product_v1",
  definition_hash: "hash",
  settings: {},
  seed: async function* () {},
  fields: {
    id: { type: "keyword", filterable: true },
    title: { type: "text", searchable: { weight: 3 }, sortable: true },
    description: { type: "text", searchable: true, retrievable: false },
    handle: { type: "keyword", filterable: true },
    thumbnail: { type: "keyword" },
    status: { type: "keyword", filterable: true, retrievable: false },
    category: { type: "keyword", array: true, filterable: true, facetable: true },
    min_price_eur: { type: "float", filterable: true, sortable: true, facetable: { types: ["stats"] } },
    on_sale_eur: { type: "boolean", filterable: true },
    created_at: { type: "date", filterable: true, sortable: true },
  },
  ...overrides,
})
