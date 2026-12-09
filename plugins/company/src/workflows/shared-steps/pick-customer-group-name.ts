import type { ICustomerModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  customerGroupNameCandidates,
  pickCustomerGroupName,
} from "../../companies/customer-group-name"

export type PickCustomerGroupNameStepInput = {
  name: string
  // When renaming, the company's own group doesn't count as taken.
  current_group_id?: string
}

// Picks a free customer group name for a company. Read-only, so no
// compensation. Two creates racing for the same name can still collide; the
// unique index makes the loser fail cleanly.
export const pickCustomerGroupNameStep = createStep(
  "pick-customer-group-name",
  async (input: PickCustomerGroupNameStepInput, { container }) => {
    const customers = container.resolve<ICustomerModuleService>(
      Modules.CUSTOMER
    )
    const existing = await customers.listCustomerGroups(
      { name: { $in: customerGroupNameCandidates(input.name) } },
      { select: ["id", "name"] }
    )
    const taken = new Set(
      existing
        .filter((group) => group.id !== input.current_group_id)
        .map((group) => group.name)
        .filter((name): name is string => Boolean(name))
    )
    const name = pickCustomerGroupName(input.name, taken)

    if (!name) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Too many customer groups are already named after "${input.name}". Choose a different company name.`
      )
    }

    return new StepResponse(name)
  }
)
