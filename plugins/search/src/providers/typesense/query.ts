import type { SearchTypes } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"

import { compileFilters } from "./filters"
import { fromTypesenseDocument, planIndex, PROVIDER } from "./schema"
import type { IndexPlan, TypesenseSearchParams } from "./types"

const DEFAULT_TAKE = 20
const SCORE_KEY = "_score"

const invalid = (message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message)

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const numberOr = (value: unknown, fallback: number) =>
  typeof value === "number" ? value : fallback

const searchableFields = (input: SearchTypes.ProviderSearchQuery, plan: IndexPlan) => {
  const requested = input.search_options?.attributes_to_search_on
  if (requested) {
    for (const path of requested) {
      if (!plan.get(path)?.searchable) {
        throw invalid(`Field "${path}" is not searchable on search index "${input.index.name}"`)
      }
    }
    return requested
  }
  return [...plan].filter(([, field]) => field.searchable).map(([name]) => name)
}

const sortBy = (input: SearchTypes.ProviderSearchQuery, plan: IndexPlan) =>
  Object.entries(input.pagination?.order ?? {}).map(([path, direction]) => {
    const order = direction === "DESC" ? "desc" : "asc"
    if (path === SCORE_KEY) return `_text_match:${order}`
    const field = plan.get(path)
    if (!field?.sortable || field.array) throw invalid(`Field "${path}" is not sortable`)
    return `${path}:${order}`
  })

type ValueFacet = Extract<SearchTypes.SearchFacetRequest, { type?: "value" }>

const facetRequest = (request: string | SearchTypes.SearchFacetRequest): SearchTypes.SearchFacetRequest =>
  typeof request === "string" ? { field: request } : request

const facetExpression = (request: string | SearchTypes.SearchFacetRequest, plan: IndexPlan) => {
  const facet = facetRequest(request)
  if (!plan.get(facet.field)?.facetable) throw invalid(`Field "${facet.field}" is not facetable`)
  if (facet.type === "stats") return facet.field
  if (facet.type !== "range") {
    return facet.sort === "alpha" ? `${facet.field}(sort_by: _alpha:asc)` : facet.field
  }
  const ranges = facet.ranges.map((range, i) => {
    if (typeof range.from !== "number" || typeof range.to !== "number") {
      throw invalid(`Range facets on Typesense need a numeric from and to, on "${facet.field}"`)
    }
    const key = range.key ?? `${range.from}-${range.to}`
    if (!/^[A-Za-z0-9_-]+$/.test(key)) {
      throw invalid(`Range facet key ${i} on "${facet.field}" may only hold letters, digits, - and _`)
    }
    return `${key}:[${range.from}, ${range.to}]`
  })
  return `${facet.field}(${ranges.join(", ")})`
}

const rejectUnsupported = (input: SearchTypes.ProviderSearchQuery) => {
  const options = input.search_options ?? {}
  const refused = [
    options.distinct && "distinct",
    options.min_score !== undefined && "min_score",
    options.locales?.length && "locales",
    options.vector && "vector",
    input.pagination?.cursor && "cursor",
  ].filter(Boolean)
  if (refused.length) throw invalid(`Typesense doesn't support ${refused.join(", ")}`)
}

const matchParams = (options: SearchTypes.SearchOptions) => {
  switch (options.match_strategy) {
    case "any":
      return { prefix: false }
    case "last":
      return { prefix: true, drop_tokens_threshold: 0 }
    default:
      return { prefix: false, drop_tokens_threshold: 0 }
  }
}

export function toSearchParams(input: SearchTypes.ProviderSearchQuery): TypesenseSearchParams {
  rejectUnsupported(input)
  const plan = planIndex(input.index)
  const options = input.search_options ?? {}
  const queryBy = searchableFields(input, plan)
  const typo = input.index.settings.typo_tolerance
  const typosOff = options.typo_tolerance === false || typo?.enabled === false
  const disabled = new Set(typo?.disabled_on_attributes ?? [])
  const filterBy = compileFilters(input.filters, plan)
  const sort = sortBy(input, plan)
  const facets = (options.facets ?? []).map((facet) => facetExpression(facet, plan))
  const valueFacet = (options.facets ?? [])
    .map(facetRequest)
    .find((facet): facet is ValueFacet => facet.type === undefined || facet.type === "value")
  const highlight = options.highlight
  // A snippet carries the field's text, so only fields the index may return are highlighted.
  const highlightFields = (highlight === true ? queryBy : highlight ? highlight.fields : []).filter(
    (path) => plan.get(path)?.retrievable,
  )

  if (input.q && !queryBy.length) {
    throw invalid(`Search index "${input.index.name}" has no searchable fields`)
  }

  return {
    ...options.provider_options?.[PROVIDER],
    collection: input.index.physical_name,
    q: input.q || "*",
    ...(queryBy.length ? { query_by: queryBy.join(",") } : {}),
    ...(queryBy.length ? { query_by_weights: queryBy.map((path) => plan.get(path)?.weight ?? 1).join(",") } : {}),
    ...(queryBy.length
      ? { num_typos: queryBy.map((path) => (typosOff || disabled.has(path) ? 0 : 2)).join(",") }
      : {}),
    ...(typo?.min_word_size_for_one_typo ? { min_len_1typo: typo.min_word_size_for_one_typo } : {}),
    ...(typo?.min_word_size_for_two_typos ? { min_len_2typo: typo.min_word_size_for_two_typos } : {}),
    ...matchParams(options),
    ...(filterBy ? { filter_by: filterBy } : {}),
    ...(sort.length ? { sort_by: sort.join(",") } : {}),
    ...(facets.length ? { facet_by: facets.join(",") } : {}),
    ...(valueFacet?.limit ? { max_facet_values: valueFacet.limit } : {}),
    ...(valueFacet?.query ? { facet_query: `${valueFacet.field}:${valueFacet.query}` } : {}),
    ...(highlightFields.length && input.q
      ? {
          highlight_fields: highlightFields.join(","),
          highlight_start_tag: (typeof highlight === "object" && highlight.pre_tag) || "<mark>",
          highlight_end_tag: (typeof highlight === "object" && highlight.post_tag) || "</mark>",
          ...(typeof highlight === "object" && highlight.snippet
            ? typeof highlight.snippet === "object"
              ? { snippet_threshold: highlight.snippet.length }
              : {}
            : { highlight_full_fields: highlightFields.join(",") }),
        }
      : {}),
    include_fields: input.attributes_to_retrieve.length
      ? [...new Set(["id", ...input.attributes_to_retrieve])].join(",")
      : "id",
    offset: input.pagination?.skip ?? 0,
    limit: input.pagination?.take ?? DEFAULT_TAKE,
  }
}

const highlightsOf = (hit: Record<string, unknown>) => {
  if (!Array.isArray(hit.highlights)) return undefined
  const highlights: Record<string, string[]> = {}
  for (const item of hit.highlights.filter(isRecord)) {
    if (typeof item.field !== "string") continue
    const values = Array.isArray(item.snippets)
      ? item.snippets.filter((value): value is string => typeof value === "string")
      : typeof item.value === "string"
        ? [item.value]
        : typeof item.snippet === "string"
          ? [item.snippet]
          : []
    highlights[item.field] = values
  }
  return highlights
}

const facetResult = (
  request: string | SearchTypes.SearchFacetRequest,
  counts: Record<string, unknown> | undefined,
): SearchTypes.SearchFacetResult => {
  const facet = facetRequest(request)
  const values = Array.isArray(counts?.counts)
    ? counts.counts.filter(isRecord).map((count) => ({
        value: String(count.value),
        count: numberOr(count.count, 0),
      }))
    : []
  const stats = isRecord(counts?.stats) ? counts.stats : {}
  if (facet.type === "stats") {
    return {
      type: "stats",
      min: numberOr(stats.min, 0),
      max: numberOr(stats.max, 0),
      avg: numberOr(stats.avg, 0),
      sum: numberOr(stats.sum, 0),
      count: numberOr(stats.total_values, 0),
    }
  }
  if (facet.type === "range") {
    const byKey = new Map(values.map((value) => [value.value, value.count]))
    return {
      type: "range",
      ranges: facet.ranges.map((range) => {
        const key = range.key ?? `${range.from}-${range.to}`
        return { key, from: range.from, to: range.to, count: byKey.get(key) ?? 0 }
      }),
    }
  }
  return { type: "value", values }
}

export function toSearchResult(
  input: SearchTypes.ProviderSearchQuery,
  response: Record<string, unknown>,
): SearchTypes.SearchResult {
  const plan = planIndex(input.index)
  const options = input.search_options ?? {}
  const hits = Array.isArray(response.hits) ? response.hits.filter(isRecord) : []
  const facetCounts = Array.isArray(response.facet_counts)
    ? response.facet_counts.filter(isRecord)
    : []

  return {
    hits: hits.flatMap((hit) => {
      if (!isRecord(hit.document) || typeof hit.document.id !== "string") return []
      const highlights = options.highlight && input.q ? highlightsOf(hit) : undefined
      return [
        {
          id: hit.document.id,
          document: fromTypesenseDocument(hit.document, plan),
          ...(options.include_score && typeof hit.text_match === "number"
            ? { score: hit.text_match }
            : {}),
          ...(highlights ? { highlights } : {}),
        },
      ]
    }),
    ...(options.facets?.length
      ? {
          facets: Object.fromEntries(
            options.facets.map((request) => {
              const field = typeof request === "string" ? request : request.field
              const counts = facetCounts.find((facet) => facet.field_name === field)
              return [field, facetResult(request, counts)]
            }),
          ),
        }
      : {}),
    metadata: {
      skip: input.pagination?.skip ?? 0,
      take: input.pagination?.take ?? DEFAULT_TAKE,
      count: options.count === "none" ? null : numberOr(response.found, 0),
      ...(input.q ? { query: input.q } : {}),
      ...(typeof response.search_time_ms === "number"
        ? { processing_time_ms: response.search_time_ms }
        : {}),
    },
  }
}
