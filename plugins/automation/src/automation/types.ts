import type {
  AutomationActionType,
  AutomationCondition,
  AutomationConditionOperator,
  AutomationConditions,
  AutomationDeliveryStatus,
  AutomationEventField,
  AutomationWebhookPayload,
} from "@waylo-commerce/types"

export type {
  AutomationActionType,
  AutomationCondition,
  AutomationConditionOperator,
  AutomationConditions,
  AutomationDeliveryStatus,
  AutomationEventField,
  AutomationWebhookPayload,
}

export type AutomationEventDefinition = {
  name: string
  label: string
  group: string
  entity: string
  fields: AutomationEventField[]
}

export type WebhookActionConfig = { url: string }
export type EmailActionConfig = { to: string[]; template: string }
export type SlackActionConfig = { webhook_url: string; text: string }

export type StoredActionConfig = {
  url?: string
  to?: string[]
  template?: string
  webhook_url?: string
  text?: string
}

export type SendResult =
  | { ok: true; response_status: number | null }
  | { ok: false; response_status: number | null; error: string; retryable: boolean }
