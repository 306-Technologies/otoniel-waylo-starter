import { OPERATOR_LABELS } from "./labels"
import type { AutomationConditionOperator, AutomationEvent } from "./types"

type Rule = { field: string; operator: AutomationConditionOperator; value?: unknown }

const valueText = (value: unknown): string =>
  Array.isArray(value) ? value.join(", ") : value === undefined || value === null ? "" : String(value)

export const fieldLabelOf = (event: AutomationEvent | undefined, key: string): string =>
  event?.fields.find((field) => field.key === key)?.label ?? key

export const ruleText = (rule: Rule, event: AutomationEvent | undefined): string => {
  const label = fieldLabelOf(event, rule.field) || "Field"
  const value = valueText(rule.value)
  return rule.operator === "exists"
    ? `${label} ${OPERATOR_LABELS.exists}`
    : `${label} ${OPERATOR_LABELS[rule.operator]} ${value || "…"}`
}

export const conditionsSummary = (
  rules: Rule[],
  match: "all" | "any",
  event: AutomationEvent | undefined
): { title: string; subtitle?: string } => {
  if (!rules.length) {
    return { title: "Always", subtitle: "Runs on every event" }
  }
  const [first, ...rest] = rules.map((rule) => ruleText(rule, event))
  return {
    title: first,
    subtitle: rest.length ? `${match === "any" ? "or" : "and"} ${rest.join(match === "any" ? ", or " : ", and ")}` : undefined,
  }
}

export const actionTitle = (
  type: "webhook" | "email" | "slack",
  config: { url?: string; url_hint?: string; to?: string; template?: string; text?: string; webhook_url_hint?: string }
): { title: string; subtitle?: string } => {
  if (type === "webhook") {
    return { title: "Send webhook", subtitle: config.url || config.url_hint || "No URL yet" }
  }
  if (type === "email") {
    return { title: "Send email", subtitle: config.to ? `To ${config.to}` : "No recipients yet" }
  }
  return { title: "Post to Slack", subtitle: config.text || config.webhook_url_hint || "No message yet" }
}
