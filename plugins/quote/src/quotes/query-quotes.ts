import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { quoteNotFoundError } from "../errors"

export type QuoteGraphFilters = Record<string, unknown>

export type QuotePagination = {
  skip: number
  take?: number
  order?: Record<string, string>
}

// Quote reads through the query graph, so the draft order, customer, company,
// and messages come back through the read-only links.
export async function queryQuote<T>(
  container: MedusaContainer,
  id: string,
  fields: string[],
  filters: QuoteGraphFilters = {}
): Promise<T> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "quote",
    fields,
    filters: { ...filters, id },
  })
  const [quote]: T[] = data

  if (!quote) {
    throw quoteNotFoundError(id)
  }

  return quote
}

export async function queryQuotes<T>(
  container: MedusaContainer,
  fields: string[],
  filters: QuoteGraphFilters,
  pagination: QuotePagination
): Promise<{ quotes: T[]; count: number; skip: number; take: number }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "quote",
    fields,
    filters,
    pagination,
  })
  const quotes: T[] = data

  return {
    quotes,
    count: metadata?.count ?? quotes.length,
    skip: metadata?.skip ?? pagination.skip,
    take: metadata?.take ?? pagination.take ?? quotes.length,
  }
}
