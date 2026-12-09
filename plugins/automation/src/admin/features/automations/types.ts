import type {
  AdminApiOperations,
  Automation,
  AutomationAction,
  AutomationActionType,
  AutomationCondition,
  AutomationConditionOperator,
  AutomationDelivery,
  AutomationDeliveryStatus,
  AutomationEvent,
  AutomationEventField,
  AutomationSecret,
  CreateAutomation,
  UpdateAutomation,
} from "@waylo-commerce/types"

type Ok<Operation extends keyof AdminApiOperations> = AdminApiOperations[Operation] extends {
  responses: { 200: { content: { "application/json": infer Body } } }
}
  ? Body
  : never

export type {
  Automation,
  AutomationAction,
  AutomationActionType,
  AutomationCondition,
  AutomationConditionOperator,
  AutomationDelivery,
  AutomationDeliveryStatus,
  AutomationEvent,
  AutomationEventField,
  AutomationSecret,
  CreateAutomation,
  UpdateAutomation,
}

export type ListAutomationsResponse = Ok<"listAdminAutomations">
export type AutomationResponse = Ok<"getAdminAutomation">
export type SavedAutomationResponse = Ok<"updateAdminAutomation">
export type AutomationEventsResponse = Ok<"listAdminAutomationEvents">
export type ListDeliveriesResponse = Ok<"listAdminAutomationDeliveries">
export type DeliveryResponse = Ok<"retryAdminAutomationDelivery">
export type TestAutomationResponse = Ok<"testAdminAutomation">
export type RotateSecretResponse = Ok<"rotateAdminAutomationSecret">
export type ListQuery = { limit: number; offset: number; order?: string }
export type ListDeliveriesQuery = ListQuery & { status?: AutomationDeliveryStatus[] }
