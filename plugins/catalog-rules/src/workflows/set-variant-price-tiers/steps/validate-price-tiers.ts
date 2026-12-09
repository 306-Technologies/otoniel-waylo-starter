import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { type TierInput, tierProblem } from "../../../price-tiers/tiers"

export const validatePriceTiersStep = createStep("validate-price-tiers", async (tiers: TierInput[]) => {
  const problem = tierProblem(tiers)
  if (problem) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Tier ${problem.index + 1}: ${problem.message}`)
  }
  return new StepResponse(tiers)
})
