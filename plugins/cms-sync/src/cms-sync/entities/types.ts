import { MedusaError } from "@medusajs/framework/utils"
import type { z } from "@medusajs/framework/zod"
import type { CmsDocument } from "../client"

export const ENTITY_NAMES = ["product", "category", "collection"] as const
export type EntityName = (typeof ENTITY_NAMES)[number]

export const CATALOG_COLLECTIONS = [
  "catalog-products",
  "catalog-categories",
  "catalog-collections",
] as const
export type CatalogCollection = (typeof CATALOG_COLLECTIONS)[number]

// A Payload id for a Medusa id of another synced entity, or null when the CMS doesn't have it yet.
export type PayloadIdOf = (
  entity: EntityName,
  medusaId: string,
) => number | null

// Medusa ids of other synced entities a record links to. They are written as Payload ids.
export type Links = { entity: EntityName; medusaIds: string[] }[]

// Events about a record that isn't synced on its own (a variant, an option), and how to find the
// synced records it belongs to. Deleted rows are included, so a delete event still finds them.
export type ChildEvents = {
  events: string[]
  queryEntity: string
  fields: string[]
  ids: (row: unknown) => string[]
}

// A Query row that passed its entity's schema.
export type PreparedRecord = {
  links: Links
  toDocument: (payloadIdOf: PayloadIdOf) => CmsDocument
}

type EntityMeta = {
  name: EntityName
  collection: CatalogCollection
  queryEntity: string
  // Root fields only come back for live rows: the send reads live records, so deleted children
  // are never mapped.
  fields: string[]
  // Events whose `data.id` is this entity's own id.
  events: string[]
  childEvents: ChildEvents[]
}

/**
 * One synced entity (ADR 0019, "Registry"): what Medusa calls it and which fields Query loads,
 * the CMS collection it lands in, the events that re-sync it, and `prepare`, which checks a Query
 * row and returns its links and the Medusa-owned fields of its CMS document.
 */
export type SyncEntity = EntityMeta & {
  prepare: (row: unknown) => PreparedRecord
}

// The schema is the boundary: Query rows are untyped, so each entity parses its own shape and its
// mappers are typed from that. A row that doesn't fit throws, and the send records it as failed.
export const defineSyncEntity = <TSchema extends z.ZodType>(
  spec: EntityMeta & {
    schema: TSchema
    dependsOn: (record: z.infer<TSchema>) => Links
    toDocument: (
      record: z.infer<TSchema>,
      payloadIdOf: PayloadIdOf,
    ) => CmsDocument
  },
): SyncEntity => {
  const { schema, dependsOn, toDocument, ...meta } = spec
  return {
    ...meta,
    prepare: (row) => {
      const record = schema.parse(row)
      return {
        links: dependsOn(record),
        toDocument: (payloadIdOf) => toDocument(record, payloadIdOf),
      }
    },
  }
}

// Payload ids for the links. Callers only build a document once every link resolves.
export const resolved =
  (payloadIdOf: PayloadIdOf, entity: EntityName) =>
  (medusaId: string): number => {
    const id = payloadIdOf(entity, medusaId)
    if (id === null) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Link ${entity} ${medusaId} is not in the CMS yet`,
      )
    }
    return id
  }
