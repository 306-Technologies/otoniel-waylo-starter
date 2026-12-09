import type { LinkDefinition } from "@medusajs/framework/types"
import { Modules, OrderStatus } from "@medusajs/framework/utils"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  createOrderWorkflow,
  createRemoteLinkStep,
} from "@medusajs/medusa/core-flows"
import { COMPANY_MODULE } from "../../modules/company"
import { createSalesRepOrderStep } from "./steps/create-sales-rep-order"
import {
  planCompanyDraftOrderStep,
  type CreateCompanyDraftOrderInput,
} from "./steps/plan-company-draft-order"

// Starts a native draft order for one of a company's buyers, for a sales rep
// ordering on their behalf. Linked to the company and recorded against the
// rep up front, so the order is attributed before anyone edits it.
export const createCompanyDraftOrderWorkflow = createWorkflow(
  "create-company-draft-order",
  function (input: CreateCompanyDraftOrderInput) {
    const plan = planCompanyDraftOrderStep(input)
    const orderInput = transform({ plan }, ({ plan }) => ({
      ...plan,
      status: OrderStatus.DRAFT,
      is_draft_order: true,
    }))
    const order = createOrderWorkflow.runAsStep({ input: orderInput })
    const links = transform({ input, order }, ({ input, order }): LinkDefinition[] => [
      {
        [COMPANY_MODULE]: { company_id: input.company_id },
        [Modules.ORDER]: { order_id: order.id },
      },
    ])
    createRemoteLinkStep(links)
    const record = transform({ input, order }, ({ input, order }) => ({
      order_id: order.id,
      user_id: input.sales_rep_id,
      company_id: input.company_id,
    }))
    createSalesRepOrderStep(record)

    return new WorkflowResponse(
      transform({ input, order }, ({ input, order }) => ({
        id: order.id,
        company_id: input.company_id,
        customer_id: input.customer_id,
        sales_rep_id: input.sales_rep_id,
        email: order.email,
        region_id: order.region_id,
        currency_code: order.currency_code,
        created_at: order.created_at,
      }))
    )
  }
)
