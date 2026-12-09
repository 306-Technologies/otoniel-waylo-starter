import { category } from "./category"
import { collection } from "./collection"
import { product } from "./product"
import type { EntityName, SyncEntity } from "./types"

export {
  CATALOG_COLLECTIONS,
  ENTITY_NAMES,
  type CatalogCollection,
  type EntityName,
  type Links,
  type PayloadIdOf,
  type PreparedRecord,
  type SyncEntity,
} from "./types"

// The registry (ADR 0019). Order matters for a full sync: an entity comes after those it links to.
export const SYNC_ENTITIES: readonly SyncEntity[] = [
  category,
  collection,
  product,
]

const BY_NAME: Record<EntityName, SyncEntity> = {
  category,
  collection,
  product,
}

export const syncEntity = (name: EntityName): SyncEntity => BY_NAME[name]

// Every event the subscriber listens to.
export const SYNC_EVENT_NAMES: string[] = [
  ...new Set(
    SYNC_ENTITIES.flatMap((entity) => [
      ...entity.events,
      ...entity.childEvents.flatMap((child) => child.events),
    ]),
  ),
]
