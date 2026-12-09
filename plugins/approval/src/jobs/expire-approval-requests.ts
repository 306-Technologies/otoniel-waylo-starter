import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { expireApprovalRequestsWorkflow } from "../workflows/expire-approval-requests"

export default async function expireApprovalRequests(
  container: MedusaContainer
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { result } = await expireApprovalRequestsWorkflow(container).run({
    input: { now: new Date() },
  })

  if (result.length) {
    logger.info(`[approval:expire] Expired ${result.length} approval requests`)
  } else {
    logger.debug("[approval:expire] No approval requests to expire")
  }
}

export const config = {
  name: "expire-approval-requests",
  schedule: "*/15 * * * *",
}
