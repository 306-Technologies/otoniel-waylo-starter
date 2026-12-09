import { z } from "zod"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const listOf = (value: string): string[] =>
  value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
import type { Automation, CreateAutomation } from "../types"

const RuleSchema = z.object({
  field: z.string().min(1, "Choose a field"),
  operator: z.enum(["eq", "neq", "gt", "gte", "lt", "lte", "contains", "in", "exists"]),
  value: z.string().max(500),
})

const ActionSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["webhook", "email", "slack"]),
  url: z.string(),
  to: z.string(),
  template: z.string(),
  webhook_url: z.string(),
  url_hint: z.string().optional(),
  webhook_url_hint: z.string().optional(),
  text: z.string().max(2000),
})

export const AutomationFormSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(100),
    description: z.string().trim().max(500),
    event: z.string().min(1, "Choose an event"),
    is_active: z.boolean(),
    match: z.enum(["all", "any"]),
    rules: z.array(RuleSchema).max(20),
    actions: z.array(ActionSchema).min(1, "Add at least one action").max(10),
  })
  .superRefine((values, ctx) => {
    values.rules.forEach((rule, index) => {
      if (rule.operator !== "exists" && !rule.value.trim()) {
        ctx.addIssue({ code: "custom", path: ["rules", index, "value"], message: "Enter a value" })
      } else if (rule.operator === "in" && !listOf(rule.value).length) {
        ctx.addIssue({ code: "custom", path: ["rules", index, "value"], message: "Enter one or more values, separated by commas" })
      }
    })
    values.actions.forEach((action, index) => {
      const issue = (field: string, message: string) =>
        ctx.addIssue({ code: "custom", path: ["actions", index, field], message })
      if (action.type === "webhook" && !action.url.trim() && !action.id) {
        issue("url", "Enter the URL to send to")
      }
      if (action.type === "email" && !listOf(action.to).length) {
        issue("to", "Enter one or more addresses")
      } else if (action.type === "email" && listOf(action.to).some((address) => !EMAIL.test(address))) {
        issue("to", "One of these isn't a valid email address")
      }
      if (action.type === "email" && !action.template.trim()) {
        issue("template", "Enter the template id")
      }
      if (action.type === "slack" && !action.webhook_url.trim() && !action.id) {
        issue("webhook_url", "Enter the Slack incoming webhook URL")
      }
      if (action.type === "slack" && !action.text.trim()) {
        issue("text", "Enter the message")
      }
    })
  })

export type AutomationFormValues = z.infer<typeof AutomationFormSchema>
export type ActionFormValues = AutomationFormValues["actions"][number]

export const emptyAction = (type: ActionFormValues["type"]): ActionFormValues => ({
  type,
  url: "",
  to: "",
  template: "",
  webhook_url: "",
  text: type === "slack" ? "{{type}}: {{data.id}}" : "",
})

export const toFormValues = (automation?: Automation): AutomationFormValues => ({
  name: automation?.name ?? "",
  description: automation?.description ?? "",
  event: automation?.event ?? "",
  is_active: automation?.is_active ?? true,
  match: automation?.conditions?.match ?? "all",
  rules: (automation?.conditions?.rules ?? []).map((rule) => ({
    field: rule.field,
    operator: rule.operator,
    value: Array.isArray(rule.value) ? rule.value.join(", ") : rule.value === undefined || rule.value === null ? "" : String(rule.value),
  })),
  actions: automation?.actions.map((action) => ({
    ...emptyAction(action.type),
    id: action.id,
    url: "",
    url_hint: action.config.url_hint,
    to: (action.config.to ?? []).join(", "),
    template: action.config.template ?? "",
    text: action.config.text ?? "",
    webhook_url_hint: action.config.webhook_url_hint,
  })) ?? [emptyAction("webhook")],
})

export const toAutomationBody = (values: AutomationFormValues): CreateAutomation => ({
  name: values.name,
  description: values.description || null,
  event: values.event,
  is_active: values.is_active,
  conditions: values.rules.length
    ? {
        match: values.match,
        rules: values.rules.map((rule) => ({
          field: rule.field,
          operator: rule.operator,
          ...(rule.operator === "exists" ? {} : { value: rule.operator === "in" ? listOf(rule.value) : rule.value.trim() }),
        })),
      }
    : null,
  actions: values.actions.map((action) => {
    const id = action.id ? { id: action.id } : {}
    switch (action.type) {
      case "webhook":
        return { ...id, type: "webhook", config: action.url.trim() ? { url: action.url.trim() } : {} }
      case "email":
        return { ...id, type: "email", config: { to: listOf(action.to), template: action.template.trim() } }
      case "slack":
        return {
          ...id,
          type: "slack",
          config: { text: action.text, ...(action.webhook_url.trim() ? { webhook_url: action.webhook_url.trim() } : {}) },
        }
    }
  }),
})
