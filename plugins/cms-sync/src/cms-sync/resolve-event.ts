import { SYNC_ENTITIES, type EntityName } from "./entities"
import type { CatalogReader } from "./query"
import type { ItemKey } from "./record-items"

/**
 * The synced records an event is about. A product, category or collection event names its own
 * record. A variant, option or option value event names a child, so its products are looked up,
 * deleted rows included so a delete still finds them. An option shared by several products
 * re-syncs each of them.
 */
export async function resolveEvent(
  reader: CatalogReader,
  name: string,
  id: string,
): Promise<ItemKey[]> {
  const keys: ItemKey[] = []
  for (const entity of SYNC_ENTITIES) {
    const own: EntityName = entity.name
    if (entity.events.includes(name)) keys.push({ entity: own, medusa_id: id })
    for (const child of entity.childEvents) {
      if (!child.events.includes(name)) continue
      const rows = await reader.rows({
        entity: child.queryEntity,
        fields: child.fields,
        ids: [id],
        withDeleted: true,
      })
      for (const row of rows) {
        for (const medusa_id of child.ids(row)) {
          keys.push({ entity: own, medusa_id })
        }
      }
    }
  }
  return keys
}
