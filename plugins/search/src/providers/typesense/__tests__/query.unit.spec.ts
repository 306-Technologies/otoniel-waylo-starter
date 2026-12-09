import type { SearchTypes } from "@medusajs/framework/types"

import { toSearchParams, toSearchResult } from "../query"
import { collectionSchema, toTypesenseDocument, planIndex } from "../schema"
import { productIndex } from "./fixtures"

const query = (
  overrides: Partial<SearchTypes.ProviderSearchQuery> = {},
): SearchTypes.ProviderSearchQuery => ({
  index: productIndex(),
  attributes_to_retrieve: ["title", "handle"],
  ...overrides,
})

describe("collectionSchema", () => {
  it("maps fields to optional Typesense fields and leaves id to Typesense", () => {
    const schema = collectionSchema("waylo_commerce_acme_product_v1", productIndex())
    const byName = Object.fromEntries(schema.fields.map((field) => [field.name, field]))

    expect(byName.id).toBeUndefined()
    expect(byName.title).toEqual({ name: "title", type: "string", optional: true, sort: true })
    expect(byName.thumbnail).toEqual({ name: "thumbnail", type: "string", optional: true, index: false })
    expect(byName.category).toEqual({ name: "category", type: "string[]", optional: true, facet: true })
    expect(byName.min_price_eur.type).toBe("float")
    expect(byName.created_at.type).toBe("int64")
  })

  it("refuses what the first version can't hold", () => {
    const withObject = productIndex({ fields: { id: { type: "keyword" }, meta: { type: "object" } } })
    expect(() => collectionSchema("x", withObject)).toThrow(/"meta" has type "object"/)
    expect(() => collectionSchema("x", productIndex({ primary_key: "handle" }))).toThrow(/primary key/)
  })
})

describe("toTypesenseDocument", () => {
  it("stores dates as epoch milliseconds", () => {
    const plan = planIndex(productIndex())
    expect(
      toTypesenseDocument({ id: "prod_1", created_at: "2026-01-01T00:00:00.000Z", title: null }, plan),
    ).toEqual({ id: "prod_1", created_at: Date.parse("2026-01-01T00:00:00.000Z"), title: null })
  })
})

describe("toSearchParams", () => {
  it("builds a query from the definition's searchable fields and weights", () => {
    const params = toSearchParams(
      query({
        q: "shirt",
        filters: { status: "published" },
        pagination: { skip: 20, take: 10, order: { min_price_eur: "DESC", _score: "DESC" } },
        search_options: {
          facets: ["category", { field: "min_price_eur", type: "stats" }],
          highlight: true,
        },
      }),
    )

    expect(params).toMatchObject({
      collection: "waylo_commerce_acme_product_v1",
      q: "shirt",
      query_by: "title,description",
      query_by_weights: "3,1",
      num_typos: "2,2",
      filter_by: "status:=`published`",
      sort_by: "min_price_eur:desc,_text_match:desc",
      facet_by: "category,min_price_eur",
      highlight_fields: "title",
      include_fields: "id,title,handle",
      offset: 20,
      limit: 10,
    })
  })

  it("matches every term by default and prefixes the last for typeahead", () => {
    expect(toSearchParams(query({ q: "a" }))).toMatchObject({ prefix: false, drop_tokens_threshold: 0 })
    expect(toSearchParams(query({ q: "a", search_options: { match_strategy: "last" } }))).toMatchObject({
      prefix: true,
    })
  })

  it("turns typos off per field and for the whole query", () => {
    const index = productIndex({ settings: { typo_tolerance: { disabled_on_attributes: ["description"] } } })
    expect(toSearchParams(query({ index, q: "a" })).num_typos).toBe("2,0")
    expect(toSearchParams(query({ q: "a", search_options: { typo_tolerance: false } })).num_typos).toBe("0,0")
  })

  it("refuses options Typesense can't honour and fields the index can't sort or search", () => {
    expect(() => toSearchParams(query({ search_options: { distinct: "handle" } }))).toThrow(/distinct/)
    expect(() => toSearchParams(query({ pagination: { order: { category: "ASC" } } }))).toThrow(/sortable/)
    expect(() =>
      toSearchParams(query({ search_options: { attributes_to_search_on: ["handle"] } })),
    ).toThrow(/not searchable/)
  })
})

describe("toSearchResult", () => {
  it("maps hits, highlights, facets and the count", () => {
    const input = query({
      q: "shirt",
      search_options: {
        highlight: true,
        include_score: true,
        facets: ["category", { field: "min_price_eur", type: "stats" }],
      },
    })
    const result = toSearchResult(input, {
      found: 12,
      search_time_ms: 3,
      hits: [
        {
          document: { id: "prod_1", title: "Shirt", created_at: Date.parse("2026-01-01T00:00:00.000Z") },
          text_match: 99,
          highlights: [{ field: "title", snippet: "<mark>Shirt</mark>" }],
        },
        { document: { title: "no id" } },
      ],
      facet_counts: [
        { field_name: "category", counts: [{ value: "Shirts", count: 4 }] },
        { field_name: "min_price_eur", counts: [], stats: { min: 5, max: 50, avg: 20, sum: 80, total_values: 4 } },
      ],
    })

    expect(result.hits).toEqual([
      {
        id: "prod_1",
        score: 99,
        document: { id: "prod_1", title: "Shirt", created_at: "2026-01-01T00:00:00.000Z" },
        highlights: { title: ["<mark>Shirt</mark>"] },
      },
    ])
    expect(result.facets).toEqual({
      category: { type: "value", values: [{ value: "Shirts", count: 4 }] },
      min_price_eur: { type: "stats", min: 5, max: 50, avg: 20, sum: 80, count: 4 },
    })
    expect(result.metadata).toEqual({ skip: 0, take: 20, count: 12, query: "shirt", processing_time_ms: 3 })
  })
})
