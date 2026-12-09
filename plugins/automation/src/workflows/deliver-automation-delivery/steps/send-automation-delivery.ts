import { Modules } from "@medusajs/framework/utils"
import type { INotificationModuleService, MedusaContainer } from "@medusajs/framework/types"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { PAUSED_DELIVERY_ERROR } from "../../../automation/pausing"
import { sendEmail, sendSlack, sendWebhook } from "../../../automation/send"
import type { SendResult } from "../../../automation/types"
import { allowPrivateUrls } from "../../../automation/url-guard"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type SendAutomationDeliveryStepOutput =
  | { skipped: true; delivery_id: string }
  | {
      skipped: false
      delivery_id: string
      automation_id: string
      is_test: boolean
      attempts: number
      attempted_at: string
      result: SendResult
      was_attempted: boolean
    }

type NotSent = { not_sent: string }

type Delivery = Awaited<ReturnType<AutomationModuleService["listAutomationDeliveries"]>>[number]

async function attempt(
  container: MedusaContainer,
  delivery: Delivery,
  automation: { is_active: boolean } | undefined,
  now: Date
): Promise<SendResult | NotSent> {
  const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
  // Pausing stops queued sends too, so a merchant can cut off an endpoint at
  // once. Tests still go out, as they do for a paused automation.
  if (automation && !automation.is_active && !delivery.is_test) {
    return { not_sent: PAUSED_DELIVERY_ERROR }
  }
  const [action] = await service.listAutomationActions({ id: delivery.action_id })
  if (!action) {
    return { not_sent: "The action was removed." }
  }

  const { config, secret } = action
  switch (action.type) {
    case "webhook":
      return sendWebhook({
        url: config.url ?? "",
        secret: secret ?? "",
        deliveryId: delivery.id,
        payload: delivery.payload,
        now,
        allowPrivate: allowPrivateUrls(),
      })
    case "slack":
      return sendSlack({ webhookUrl: config.webhook_url ?? "", text: config.text ?? "", payload: delivery.payload })
    case "email": {
      const notifications = container.resolve<INotificationModuleService>(Modules.NOTIFICATION)
      return sendEmail({
        to: config.to ?? [],
        template: config.template ?? "",
        payload: delivery.payload,
        // Stable across attempts: Medusa skips a key it already sent and
        // re-sends one whose earlier attempt failed.
        idempotencyKey: delivery.id,
        createNotifications: (data) => notifications.createNotifications(data),
      })
    }
  }
}

// Sends once. Step output is serialized, so the attempt time travels as an
// ISO string. Runs under the delivery's lock and re-reads it first, so a
// delivery already sent by another run is skipped. Nothing to compensate: a
// sent request can't be unsent.
export const sendAutomationDeliveryStep = createStep(
  "send-automation-delivery",
  async (input: { delivery_id: string }, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [delivery] = await service.listAutomationDeliveries({ id: input.delivery_id })
    if (!delivery || delivery.status === "delivered" || delivery.status === "failed") {
      return new StepResponse<SendAutomationDeliveryStepOutput>({ skipped: true, delivery_id: input.delivery_id })
    }

    const attempts = delivery.attempts + 1
    const now = new Date()
    const [automation] = await service.listAutomations(
      { id: delivery.automation_id },
      { select: ["id", "is_active"] }
    )
    const result = await attempt(container, delivery, automation, now)
    return new StepResponse<SendAutomationDeliveryStepOutput>({
      skipped: false,
      delivery_id: delivery.id,
      automation_id: delivery.automation_id,
      is_test: delivery.is_test,
      attempts,
      attempted_at: now.toISOString(),
      result: "not_sent" in result ? { ok: false, retryable: false, response_status: null, error: result.not_sent } : result,
      was_attempted: !("not_sent" in result),
    })
  }
)
