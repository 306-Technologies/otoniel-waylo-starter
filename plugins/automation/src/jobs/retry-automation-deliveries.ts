import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { retryDueDeliveries } from "../automation/retry-due-deliveries"

export default async function retryAutomationDeliveries(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { selected, done, failed } = await retryDueDeliveries(container)
  if (selected) {
    logger.info(`[automation:retry-job] Done selected=${selected} done=${done} failed=${failed}`)
  }
}

export const config = {
  name: "retry-automation-deliveries",
  schedule: "* * * * *",
}
