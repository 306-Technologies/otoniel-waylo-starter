import type { SearchTypes } from "@medusajs/framework/types"
import {
  AbstractSearchProviderService,
  extractPrimaryKeyFilter,
  MedusaError,
} from "@medusajs/framework/utils"

import { createTypesenseClient, TypesenseError, type TypesenseClient } from "./client"
import { compileFilters } from "./filters"
import { toSearchParams, toSearchResult } from "./query"
import { collectionSchema, planIndex, PROVIDER, toTypesenseDocument } from "./schema"
import type { TypesenseProviderOptions } from "./types"

const IMPORT_BATCH = 200

const succeeded = (index: string): SearchTypes.SearchTask => ({ index, status: "succeeded" })

class TypesenseSearchService extends AbstractSearchProviderService {
  static identifier = PROVIDER

  protected readonly client_: TypesenseClient
  protected readonly prefix_: string

  constructor(_container: Record<string, unknown>, options: TypesenseProviderOptions) {
    super()
    if (!options?.url || !options.api_key || !options.collection_prefix) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "The Typesense search provider needs url, api_key and collection_prefix",
      )
    }
    this.client_ = createTypesenseClient({ url: new URL(options.url), apiKey: options.api_key })
    this.prefix_ = options.collection_prefix
  }

  // Every collection this provider touches carries the tenant's prefix, so it can never write
  // to a collection another system owns on the same Typesense cluster.
  protected own(name: string): string {
    if (!name.startsWith(this.prefix_)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Collection "${name}" is outside this store's prefix`,
      )
    }
    return name
  }

  async upsertIndex({
    index,
  }: {
    index: SearchTypes.ResolvedSearchIndexDefinition
  }): Promise<SearchTypes.SearchTask> {
    const name = this.own(index.physical_name)
    const schema = collectionSchema(name, index)
    // Typesense can't change a field's type in place, and the module only points this at an
    // index that is about to be seeded, so it is rebuilt.
    await this.client_.deleteCollection(name)
    await this.client_.createCollection(schema)
    return succeeded(name)
  }

  async deleteIndex({ index }: { index: string }): Promise<SearchTypes.SearchTask> {
    await this.client_.deleteCollection(this.own(index))
    return succeeded(index)
  }

  async listIndexes(): Promise<SearchTypes.SearchIndexInfo[]> {
    const collections = await this.client_.listCollections()
    return collections
      .filter((collection) => collection.name.startsWith(this.prefix_))
      .map((collection) => ({
        name: collection.name,
        provider: PROVIDER,
        document_count: collection.num_documents,
        ...(collection.created_at ? { created_at: new Date(collection.created_at * 1000) } : {}),
      }))
  }

  async upsertDocuments({
    index,
    definition,
    documents,
  }: {
    index: string
    definition: SearchTypes.ResolvedSearchIndexDefinition
    documents: SearchTypes.SearchDocument[]
  }): Promise<SearchTypes.SearchTask> {
    const name = this.own(index)
    const plan = planIndex(definition)
    for (let start = 0; start < documents.length; start += IMPORT_BATCH) {
      const batch = documents.slice(start, start + IMPORT_BATCH)
      const lines = await this.client_.importDocuments(
        name,
        batch.map((document) => toTypesenseDocument(document, plan)),
      )
      const failed = lines.filter((line) => !line.success)
      if (failed.length || lines.length !== batch.length) {
        throw new TypesenseError(
          `Importing into ${name}: ${failed.length || "some"} of ${batch.length} documents failed${
            failed[0]?.error ? ` (${failed[0].error})` : ""
          }`,
        )
      }
    }
    return succeeded(name)
  }

  async deleteDocuments({
    index,
    filters,
  }: SearchTypes.SearchDeleteDocumentsInput): Promise<SearchTypes.SearchTask> {
    const name = this.own(index)
    // A delete carries no definition to read field types from, so only deletes by id are taken.
    // The module's own event ingestion only deletes by id.
    const ids = extractPrimaryKeyFilter(filters, { primary_key: "id" })
    if (!ids) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Deleting from ${name} on Typesense needs a filter on id`,
      )
    }
    const filterBy = ids.length ? compileFilters({ id: { $in: ids } }, new Map()) : undefined
    if (filterBy) await this.client_.deleteDocuments(name, filterBy)
    return succeeded(name)
  }

  async clearIndex({ index }: { index: string }): Promise<SearchTypes.SearchTask> {
    await this.client_.truncate(this.own(index))
    return succeeded(index)
  }

  async search(input: SearchTypes.ProviderSearchQuery): Promise<SearchTypes.SearchResult> {
    const [result] = await this.searchMany([input])
    return result
  }

  async searchMany(inputs: SearchTypes.ProviderSearchQuery[]): Promise<SearchTypes.SearchResult[]> {
    if (!inputs.length) return []
    const params = inputs.map((input) => {
      this.own(input.index.physical_name)
      return toSearchParams(input)
    })
    const responses = await this.client_.multiSearch(params)
    return responses.map((response, i) => toSearchResult(inputs[i], response))
  }
}

export default TypesenseSearchService
