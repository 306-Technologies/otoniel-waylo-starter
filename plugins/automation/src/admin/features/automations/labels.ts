import type {
  AutomationActionType,
  AutomationConditionOperator,
  AutomationDeliveryStatus,
  AutomationEvent,
} from "./types"

export const ACTION_LABELS: Record<AutomationActionType, string> = {
  webhook: "Webhook",
  email: "Email",
  slack: "Slack",
}

export const OPERATOR_LABELS: Record<AutomationConditionOperator, string> = {
  eq: "is",
  neq: "is not",
  gt: "is more than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  contains: "contains",
  in: "is one of",
  exists: "is set",
}

export const STATUS_LABELS: Record<AutomationDeliveryStatus, { label: string; color: "green" | "orange" | "red" | "grey" }> = {
  pending: { label: "Pending", color: "grey" },
  retrying: { label: "Retrying", color: "orange" },
  delivered: { label: "Delivered", color: "green" },
  failed: { label: "Failed", color: "red" },
}

export const eventLabel = (events: AutomationEvent[] | undefined, name: string): string =>
  name === "automation.test" ? "Test" : events?.find((event) => event.name === name)?.label ?? name

export const actionSummary = (types: AutomationActionType[]): string =>
  types.map((type) => ACTION_LABELS[type]).join(", ")
