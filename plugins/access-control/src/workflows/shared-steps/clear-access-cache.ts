import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { clearAccessCache } from "../../access/access-cache"

export const clearAccessCacheStep = createStep("clear-access-cache", async () => {
  clearAccessCache()
  return new StepResponse(undefined)
})
