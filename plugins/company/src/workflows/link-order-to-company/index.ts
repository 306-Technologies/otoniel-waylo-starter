import { Modules } from "@medusajs/framework/utils"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createRemoteLinkStep } from "@medusajs/medusa/core-flows"
import { COMPANY_MODULE } from "../../modules/company"
import { resolveOrderCompanyStep } from "./steps/resolve-order-company"

// Links a placed order to its company. Safe to run more than once: an order
// that already has a company is left alone. Run by the order.placed
// subscriber and the reconcile job.
export const linkOrderToCompanyWorkflow = createWorkflow(
  "link-order-to-company",
  function (input: { order_id: string }) {
    const resolved = resolveOrderCompanyStep(input)

    when("link-order", { resolved }, ({ resolved }) =>
      Boolean(resolved.company_id)
    ).then(() => {
      const links = transform({ input, resolved }, ({ input, resolved }) => [
        {
          [COMPANY_MODULE]: { company_id: resolved.company_id ?? "" },
          [Modules.ORDER]: { order_id: input.order_id },
        },
      ])
      createRemoteLinkStep(links)
    })

    return new WorkflowResponse(resolved)
  }
)
