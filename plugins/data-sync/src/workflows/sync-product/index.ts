import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import {
  createProductsWorkflow,
  createProductVariantsWorkflow,
  updateProductsWorkflow,
  updateProductVariantsWorkflow,
} from "@medusajs/medusa/core-flows"
import type { SyncOutcome } from "../../data-sync/types"
import { createSourceReferencesStep } from "../shared-steps/create-source-references"
import { planSourceReferencesStep } from "../shared-steps/plan-source-references"
import { updateSourceReferencesStep } from "../shared-steps/update-source-references"
import { pairSyncedVariantsStep } from "./steps/pair-synced-variants"
import { planProductSyncStep, type SyncProductInput } from "./steps/plan-product-sync"

export type SyncedProduct = SyncOutcome<{ variants: { source_id: string; id: string }[] }>

// Creates or updates one product from a connected system, found by its source ID so product and variant IDs
// never change. A product whose content hash is unchanged isn't written. Variants missing from the item are
// left alone; nothing is deleted.
export const syncProductWorkflow = createWorkflow("sync-product", function (input: SyncProductInput) {
  const plan = planProductSyncStep(input)

  const created = when("create-synced-product", { plan }, ({ plan }) => plan.action === "create").then(() => {
    const products = createProductsWorkflow.runAsStep({
      input: transform({ plan }, ({ plan }) => ({ products: plan.create ? [plan.create] : [] })),
    })
    return transform({ products }, ({ products }) => products[0]?.id ?? null)
  })

  when("update-synced-product", { plan }, ({ plan }) => plan.action === "update").then(() => {
    updateProductsWorkflow.runAsStep({
      input: transform({ plan }, ({ plan }) => ({ products: plan.update ? [plan.update] : [] })),
    })
  })

  when("update-synced-variants", { plan }, ({ plan }) => plan.variant_updates.length > 0).then(() => {
    updateProductVariantsWorkflow.runAsStep({
      input: transform({ plan }, ({ plan }) => ({ product_variants: plan.variant_updates })),
    })
  })

  when("create-synced-variants", { plan }, ({ plan }) => plan.new_variants.length > 0).then(() => {
    createProductVariantsWorkflow.runAsStep({
      input: transform({ plan }, ({ plan }) => ({ product_variants: plan.new_variants })),
    })
  })

  const saved = pairSyncedVariantsStep(
    transform({ plan, created }, ({ plan, created }) => ({ product_id: plan.product_id ?? created ?? null, plan })),
  )

  when("save-synced-product-references", { plan }, ({ plan }) => plan.action !== "unchanged").then(() => {
    const refs = planSourceReferencesStep(
      transform({ plan, saved, input }, ({ plan, saved, input }) => [
        {
          entity_type: "product" as const,
          source_system: input.source_system,
          source_id: input.item.source_id,
          entity_id: saved.product_id,
          content_hash: plan.content_hash,
        },
        ...saved.variants.map((variant) => ({
          entity_type: "variant" as const,
          source_system: input.source_system,
          source_id: variant.source_id,
          entity_id: variant.id,
          content_hash: variant.content_hash,
        })),
      ]),
    )
    updateSourceReferencesStep(transform({ refs }, ({ refs }) => refs.update))
    createSourceReferencesStep(transform({ refs }, ({ refs }) => refs.create))
  })

  return new WorkflowResponse(
    transform(
      { plan, saved },
      ({ plan, saved }): SyncedProduct => ({
        status: plan.action === "create" ? "created" : plan.action === "update" ? "updated" : "unchanged",
        id: saved.product_id,
        variants: saved.variants.map(({ source_id, id }) => ({ source_id, id })),
      }),
    ),
  )
})
