import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createCustomerGroupsWorkflow, updateCustomerGroupsWorkflow } from "@medusajs/medusa/core-flows"
import type { SyncOutcome } from "../../data-sync/types"
import { createSourceReferencesStep } from "../shared-steps/create-source-references"
import { planSourceReferencesStep } from "../shared-steps/plan-source-references"
import { updateSourceReferencesStep } from "../shared-steps/update-source-references"
import { planCustomerGroupSyncStep, type SyncCustomerGroupInput } from "./steps/plan-customer-group-sync"

// Creates or renames one customer group from a connected system, found by its source ID. Membership stays
// with Waylo Commerce (companies and the admin).
export const syncCustomerGroupWorkflow = createWorkflow("sync-customer-group", function (input: SyncCustomerGroupInput) {
  const plan = planCustomerGroupSyncStep(input)

  const created = when("create-synced-customer-group", { plan }, ({ plan }) => plan.action === "create").then(() => {
    const groups = createCustomerGroupsWorkflow.runAsStep({
      input: transform({ input }, ({ input }) => ({ customersData: [{ name: input.item.name }] })),
    })
    return transform({ groups }, ({ groups }) => groups[0]?.id ?? null)
  })

  when("update-synced-customer-group", { plan }, ({ plan }) => plan.action === "update").then(() => {
    updateCustomerGroupsWorkflow.runAsStep({
      input: transform({ plan, input }, ({ plan, input }) => ({
        selector: { id: plan.customer_group_id ?? "" },
        update: { name: input.item.name },
      })),
    })
  })

  const id = transform({ plan, created }, ({ plan, created }) => plan.customer_group_id ?? created ?? "")

  when("save-synced-customer-group-reference", { plan }, ({ plan }) => plan.action !== "unchanged").then(() => {
    const refs = planSourceReferencesStep(
      transform({ plan, id, input }, ({ plan, id, input }) => [
        {
          entity_type: "customer_group" as const,
          source_system: input.source_system,
          source_id: input.item.source_id,
          entity_id: id,
          content_hash: plan.content_hash,
        },
      ]),
    )
    updateSourceReferencesStep(transform({ refs }, ({ refs }) => refs.update))
    createSourceReferencesStep(transform({ refs }, ({ refs }) => refs.create))
  })

  return new WorkflowResponse(
    transform(
      { plan, id },
      ({ plan, id }): SyncOutcome => ({
        status: plan.action === "create" ? "created" : plan.action === "update" ? "updated" : "unchanged",
        id,
      }),
    ),
  )
})
