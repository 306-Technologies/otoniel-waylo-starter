import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { z } from "@medusajs/framework/zod"
import { batchInventoryItemLevelsWorkflow } from "@medusajs/medusa/core-flows"

const Items = z.array(z.object({ variant_id: z.string(), inventory_item_id: z.string() }))
const Levels = z.array(z.object({ id: z.string(), inventory_item_id: z.string(), stocked_quantity: z.coerce.number() }))

type Undo = { location_id: string; created: string[]; restored: { inventory_item_id: string; stocked_quantity: number }[] }

// Stock is set to the file's quantity, not added to it (ADR 0022).
export const setCatalogStockStep = createStep(
  "set-catalog-stock",
  async (input: { location_id: string | null; stock: { variant_id: string; quantity: number }[] }, { container }) => {
    const empty: Undo = { location_id: input.location_id ?? "", created: [], restored: [] }
    if (!input.location_id || !input.stock.length) {
      return new StepResponse<string[], Undo>([], empty)
    }
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: links } = await query.graph({
      entity: "product_variant_inventory_item",
      fields: ["variant_id", "inventory_item_id"],
      filters: { variant_id: input.stock.map(({ variant_id }) => variant_id) },
    })
    const itemOf = new Map(Items.parse(links).map((link) => [link.variant_id, link.inventory_item_id]))
    const { data: levelRows } = await query.graph({
      entity: "inventory_level",
      fields: ["id", "inventory_item_id", "stocked_quantity"],
      filters: { inventory_item_id: [...itemOf.values()], location_id: input.location_id },
    })
    const levels = new Map(Levels.parse(levelRows).map((level) => [level.inventory_item_id, level]))
    const create: { inventory_item_id: string; location_id: string; stocked_quantity: number }[] = []
    const update: { inventory_item_id: string; location_id: string; stocked_quantity: number }[] = []
    const warnings: string[] = []
    for (const { variant_id, quantity } of input.stock) {
      const inventoryItemId = itemOf.get(variant_id)
      if (!inventoryItemId) {
        warnings.push("A variant has no inventory item, so its stock wasn't set")
        continue
      }
      const level = { inventory_item_id: inventoryItemId, location_id: input.location_id, stocked_quantity: quantity }
      if (levels.has(inventoryItemId)) {
        update.push(level)
      } else {
        create.push(level)
      }
    }
    const { result } = await batchInventoryItemLevelsWorkflow(container).run({ input: { create, update, delete: [] } })
    return new StepResponse([...new Set(warnings)], {
      location_id: input.location_id,
      created: result.created.map(({ id }) => id),
      restored: update.flatMap(({ inventory_item_id }) => {
        const before = levels.get(inventory_item_id)
        return before ? [{ inventory_item_id, stocked_quantity: before.stocked_quantity }] : []
      }),
    })
  },
  async (undo, { container }) => {
    if (!undo || (!undo.created.length && !undo.restored.length)) return
    await batchInventoryItemLevelsWorkflow(container).run({
      input: {
        create: [],
        update: undo.restored.map((level) => ({ ...level, location_id: undo.location_id })),
        delete: undo.created,
      },
    })
  },
)
