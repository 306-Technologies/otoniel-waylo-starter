import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { planStockLevels } from "../../../data-sync/plan-stock"
import { findSyncedVariantId } from "../../../data-sync/source-references"
import type { SyncInventoryLevelItem } from "../../../schemas/data-sync/sync-inventory-levels.schema"

export type SyncInventoryLevelInput = { source_system: string; item: SyncInventoryLevelItem }

type VariantRow = { manage_inventory: boolean; inventory_items: { inventory_item_id: string }[] | null }
type LevelRow = { id: string; location_id: string; stocked_quantity: number }

export const planInventoryLevelSyncStep = createStep(
  "plan-inventory-level-sync",
  async ({ source_system, item }: SyncInventoryLevelInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const variantId = await findSyncedVariantId(container, source_system, item.source_id)
    const { data: variants } = await query.graph({
      entity: "product_variant",
      fields: ["manage_inventory", "inventory_items.inventory_item_id"],
      filters: { id: variantId },
    })
    const variantRows: VariantRow[] = variants
    const variant = variantRows[0]
    const inventoryItemIds =
      variant?.manage_inventory ? (variant.inventory_items ?? []).map(({ inventory_item_id }) => inventory_item_id) : []
    const locationIds = item.levels.map(({ location_id }) => location_id)
    const [{ data: levels }, { data: locations }] = await Promise.all([
      inventoryItemIds.length === 1
        ? query.graph({
            entity: "inventory_level",
            fields: ["id", "location_id", "stocked_quantity"],
            filters: { inventory_item_id: inventoryItemIds[0], location_id: locationIds },
          })
        : Promise.resolve({ data: [] }),
      query.graph({ entity: "stock_location", fields: ["id"], filters: { id: locationIds } }),
    ])
    const levelRows: LevelRow[] = levels
    const locationRows: { id: string }[] = locations
    return new StepResponse(
      planStockLevels({
        inventory_item_ids: inventoryItemIds,
        levels: item.levels,
        existing: levelRows,
        known_location_ids: locationRows.map(({ id }) => id),
      }),
    )
  },
)
