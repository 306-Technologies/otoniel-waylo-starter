import { MedusaError } from "@medusajs/framework/utils"

export type StockLevelPlan = {
  inventory_item_id: string
  create: { inventory_item_id: string; location_id: string; stocked_quantity: number }[]
  update: { id: string; inventory_item_id: string; location_id: string; stocked_quantity: number }[]
}

// Only `stocked_quantity` is written; reservations stay with Waylo Commerce's own orders (ADR 0025).
export function planStockLevels(input: {
  inventory_item_ids: string[]
  levels: { location_id: string; stocked_quantity: number }[]
  existing: { id: string; location_id: string; stocked_quantity: number }[]
  known_location_ids: string[]
}): StockLevelPlan {
  if (input.inventory_item_ids.length !== 1) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      input.inventory_item_ids.length
        ? "The variant is made of several inventory items; set their stock in the admin"
        : "The variant doesn't manage inventory",
    )
  }
  const inventoryItemId = input.inventory_item_ids[0]
  const known = new Set(input.known_location_ids)
  const unknown = input.levels.filter(({ location_id }) => !known.has(location_id)).map(({ location_id }) => location_id)
  if (unknown.length) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Stock location ${unknown.join(", ")} was not found`)
  }
  const byLocation = new Map(input.existing.map((level) => [level.location_id, level]))
  const plan: StockLevelPlan = { inventory_item_id: inventoryItemId, create: [], update: [] }
  for (const { location_id, stocked_quantity } of input.levels) {
    const level = byLocation.get(location_id)
    if (!level) {
      plan.create.push({ inventory_item_id: inventoryItemId, location_id, stocked_quantity })
    } else if (level.stocked_quantity !== stocked_quantity) {
      plan.update.push({ id: level.id, inventory_item_id: inventoryItemId, location_id, stocked_quantity })
    }
  }
  return plan
}
