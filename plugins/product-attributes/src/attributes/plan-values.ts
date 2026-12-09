import { type AttributeForValue, type StoredAttributeValue, toStoredValue } from "./values"

export type ValueEntry = { attribute_id: string; value: unknown }

export type ValueUpsert = StoredAttributeValue & { attribute_id: string; id: string | null }

export type ValuePlan =
  | { ok: true; upserts: ValueUpsert[]; removals: string[] }
  | { ok: false; message: string }

// What setting `entries` on a product changes, given its attributes (by id) and
// the product's current value ids (by attribute id). A `null` value removes the
// product's value; removing one it doesn't have is a no-op.
export function planValueChanges(
  entries: ValueEntry[],
  attributes: Map<string, AttributeForValue>,
  existing: Map<string, string>
): ValuePlan {
  const upserts: ValueUpsert[] = []
  const removals: string[] = []

  for (const entry of entries) {
    const attribute = attributes.get(entry.attribute_id)
    if (!attribute) {
      return { ok: false, message: `Product attribute with id ${entry.attribute_id} was not found` }
    }
    const current = existing.get(entry.attribute_id) ?? null
    if (entry.value === null) {
      if (current) {
        removals.push(current)
      }
      continue
    }
    const checked = toStoredValue(attribute, entry.value)
    if (!checked.ok) {
      return checked
    }
    upserts.push({ ...checked.value, attribute_id: entry.attribute_id, id: current })
  }

  return { ok: true, upserts, removals }
}
