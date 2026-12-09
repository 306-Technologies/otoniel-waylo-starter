import { MedusaError, MedusaService } from "@medusajs/framework/utils"

import WebhookEvent from "./models/webhook-event"

export type WebhookEventClaim = {
  provider: string
  notification_id: string
  event_type: string
  transaction_id: string | null
}

const isUniqueViolation = (error: unknown): boolean =>
  (error instanceof MedusaError &&
    error.type === MedusaError.Types.INVALID_DATA &&
    error.message.endsWith("already exists.")) ||
  (typeof error === "object" && error !== null && "code" in error && error.code === "23505")

class WayloPayModuleService extends MedusaService({ WebhookEvent }) {
  async claimWebhookEvent(claim: WebhookEventClaim): Promise<string | null> {
    try {
      const created = await this.createWebhookEvents(claim)
      return created.id
    } catch (error) {
      if (isUniqueViolation(error)) return null
      throw error
    }
  }

  async releaseWebhookEvent(id: string): Promise<void> {
    await this.deleteWebhookEvents(id)
  }
}

export default WayloPayModuleService
