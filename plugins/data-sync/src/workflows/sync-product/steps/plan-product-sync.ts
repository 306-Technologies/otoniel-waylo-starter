import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { type ExistingProduct, type PlanProductInput, planProductSync } from "../../../data-sync/plan-product"
import { findReferences } from "../../../data-sync/source-references"
import type { SyncProductItem } from "../../../schemas/data-sync/sync-products.schema"

export type SyncProductInput = { source_system: string; item: SyncProductItem }

type ProductRow = {
  id: string
  options: { title: string; values: { value: string }[] | null }[] | null
  variants: { id: string }[] | null
}
type StoreRow = { default_sales_channel_id: string | null }
type ShippingProfileRow = { id: string }

export const planProductSyncStep = createStep(
  "plan-product-sync",
  async ({ source_system, item }: SyncProductInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const productRef = (await findReferences(container, "product", source_system, [item.source_id])).get(item.source_id)
    const variantRefs = await findReferences(
      container,
      "variant",
      source_system,
      item.variants.map(({ source_id }) => source_id),
    )

    let existing: ExistingProduct | null = null
    if (productRef) {
      const { data } = await query.graph({
        entity: "product",
        fields: ["id", "options.title", "options.values.value", "variants.id"],
        filters: { id: productRef.entity_id },
      })
      const rows: ProductRow[] = data
      const row = rows[0]
      existing = row
        ? {
            id: row.id,
            options: (row.options ?? []).map(({ title, values }) => ({ title, values: (values ?? []).map(({ value }) => value) })),
            variant_ids: (row.variants ?? []).map(({ id }) => id),
          }
        : null
    }

    let defaults: PlanProductInput["defaults"] = { sales_channel_id: null, shipping_profile_id: null }
    if (!existing) {
      const [{ data: stores }, { data: profiles }] = await Promise.all([
        query.graph({ entity: "store", fields: ["default_sales_channel_id"] }),
        query.graph({ entity: "shipping_profile", fields: ["id"], filters: { type: "default" } }),
      ])
      const storeRows: StoreRow[] = stores
      const profileRows: ShippingProfileRow[] = profiles
      defaults = {
        sales_channel_id: storeRows[0]?.default_sales_channel_id ?? null,
        shipping_profile_id: profileRows[0]?.id ?? null,
      }
    }

    return new StepResponse(
      planProductSync({ item, product_ref: productRef, variant_refs: variantRefs, existing, defaults }),
    )
  },
)
