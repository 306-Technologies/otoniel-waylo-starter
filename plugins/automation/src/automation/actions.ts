import { findAutomationEvent } from "./events"
import { isSlackWebhookUrl } from "./send"
import type { AutomationActionType, AutomationConditions, StoredActionConfig } from "./types"
import { isIP } from "node:net"
import { checkOutboundUrl, type Resolver } from "./url-guard"

export type ActionInput = {
  id?: string
  type: AutomationActionType
  config: StoredActionConfig
}

export type ExistingAction = {
  id: string
  type: AutomationActionType
  config: StoredActionConfig
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// The config to store for an action, keeping an existing Slack URL when the
// caller didn't send one. Returns the problem when the action can't be saved.
export async function resolveActionConfig(
  input: ActionInput,
  existing: ExistingAction | undefined,
  { allowPrivate, resolve }: { allowPrivate: boolean; resolve?: Resolver }
): Promise<{ ok: true; config: StoredActionConfig } | { ok: false; reason: string }> {
  if (existing && existing.type !== input.type) {
    return { ok: false, reason: "An action can't change its type. Remove it and add a new one." }
  }
  const config = input.config
  switch (input.type) {
    case "webhook": {
      const check = await checkOutboundUrl(config.url ?? existing?.config.url ?? "", { allowPrivate, resolve })
      return check.ok
        ? { ok: true, config: { url: check.url.toString() } }
        : { ok: false, reason: `Webhook URL: ${check.reason}` }
    }
    case "slack": {
      const webhook_url = config.webhook_url ?? existing?.config.webhook_url ?? ""
      if (!isSlackWebhookUrl(webhook_url)) {
        return { ok: false, reason: "Slack needs an https://hooks.slack.com/ incoming webhook URL." }
      }
      if (!config.text?.trim()) {
        return { ok: false, reason: "Slack needs the message text." }
      }
      return { ok: true, config: { webhook_url, text: config.text } }
    }
    case "email": {
      const to = [...new Set((config.to ?? []).map((address) => address.trim()))]
      if (!to.length || to.some((address) => !EMAIL.test(address))) {
        return { ok: false, reason: "Email needs one or more valid recipient addresses." }
      }
      if (!config.template?.trim()) {
        return { ok: false, reason: "Email needs the template id of your email provider." }
      }
      return { ok: true, config: { to, template: config.template.trim() } }
    }
  }
}

export function conditionProblems(
  event: string,
  conditions: AutomationConditions | null | undefined
): string[] {
  const definition = findAutomationEvent(event)
  if (!definition) {
    return [`"${event}" isn't an event automations can run on.`]
  }
  const keys = definition.fields.map((field) => field.key)
  return (conditions?.rules ?? []).flatMap((rule) => {
    if (!keys.includes(rule.field)) {
      return [`"${rule.field}" isn't a field of ${event}.`]
    }
    if (rule.operator === "in" && !Array.isArray(rule.value)) {
      return [`"${rule.field}" in needs a list of values.`]
    }
    if (rule.operator !== "exists" && (rule.value === undefined || rule.value === null || rule.value === "")) {
      return [`"${rule.field}" needs a value to compare.`]
    }
    return []
  })
}

const lastFour = (value: string): string => value.slice(-4)

// A subdomain can itself be a token (https://tok3n.hooks.example), so only
// the last two labels of a hostname are shown.
const hostHint = (hostname: string): string => {
  const labels = hostname.split(".")
  return isIP(hostname.replace(/^\[|\]$/g, "")) || labels.length <= 2 ? hostname : `…${labels.slice(-2).join(".")}`
}

export const urlHint = (raw: string): string => {
  try {
    const url = new URL(raw)
    const port = url.port ? `:${url.port}` : ""
    return `${url.protocol}//${hostHint(url.hostname)}${port}/…${lastFour(url.pathname + url.search)}`
  } catch {
    return "…"
  }
}

// What read routes show. Many receivers treat the URL itself as the
// credential, so webhook and Slack URLs show only as hints.
export function publicActionConfig(
  type: AutomationActionType,
  config: StoredActionConfig
): { url_hint?: string; webhook_url_hint?: string; to?: string[]; template?: string; text?: string } {
  if (type === "slack") {
    return { text: config.text, webhook_url_hint: config.webhook_url ? `…/${lastFour(config.webhook_url)}` : undefined }
  }
  if (type === "email") {
    return { to: config.to, template: config.template }
  }
  return { url_hint: config.url ? urlHint(config.url) : undefined }
}
