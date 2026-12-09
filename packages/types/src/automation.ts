import type { components as AdminComponents } from "./generated/admin-api";

/**
 * Automation types generated from docs/specs/openapi, which is the source of
 * truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = AdminComponents["schemas"];

export type Automation = Schemas["Automation"];

export type AutomationAction = Schemas["AutomationAction"];

export type AutomationActionConfig = Schemas["AutomationActionConfig"];

export type AutomationActionInput = Schemas["AutomationActionInput"];

export type AutomationActionType = Schemas["AutomationActionType"];

export type AutomationCondition = Schemas["AutomationCondition"];

export type AutomationConditionOperator = Schemas["AutomationConditionOperator"];

export type AutomationConditions = Schemas["AutomationConditions"];

export type AutomationDelivery = Schemas["AutomationDelivery"];

export type AutomationDeliveryAttempt = Schemas["AutomationDeliveryAttempt"];

export type AutomationDeliveryStatus = Schemas["AutomationDeliveryStatus"];

export type AutomationEvent = Schemas["AutomationEvent"];

export type AutomationEventField = Schemas["AutomationEventField"];

export type AutomationSecret = Schemas["AutomationSecret"];

export type AutomationWebhookPayload = Schemas["AutomationWebhookPayload"];

export type CreateAutomation = Schemas["CreateAutomation"];

export type UpdateAutomation = Schemas["UpdateAutomation"];
