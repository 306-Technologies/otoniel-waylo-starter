import http from "node:http"
import https from "node:https"
import { signWebhook } from "./signature"
import { escapeSlackText, renderTemplate } from "./template"
import type { AutomationWebhookPayload, SendResult } from "./types"
import { checkOutboundUrl, guardedLookup, type Resolver } from "./url-guard"

const TIMEOUT_MS = 10_000
const MAX_ERROR_LENGTH = 500
const SLACK_HOST = "hooks.slack.com"

export type OutboundRequest = {
  url: URL
  body: string
  headers: Record<string, string>
  // Connect only to addresses that pass the private-range check.
  pinned: boolean
}

export type Transport = (request: OutboundRequest) => Promise<{ status: number }>

// http.request never follows redirects, and with `pinned` its DNS lookup is
// the guarded one, so the address checked is the address connected to.
export const nodeTransport: Transport = ({ url, body, headers, pinned }) =>
  new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http
    const request = client.request(
      url,
      {
        method: "POST",
        headers: { ...headers, "content-length": String(Buffer.byteLength(body)) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        ...(pinned ? { lookup: guardedLookup } : {}),
      },
      (response) => {
        response.resume()
        resolve({ status: response.statusCode ?? 0 })
      }
    )
    request.on("error", reject)
    request.end(body)
  })

const failure = (
  error: string,
  { retryable = true, response_status = null }: { retryable?: boolean; response_status?: number | null } = {}
): SendResult => ({
  ok: false,
  error: error.slice(0, MAX_ERROR_LENGTH),
  retryable,
  response_status,
})

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

async function post(
  transport: Transport,
  url: URL,
  body: string,
  headers: Record<string, string>,
  pinned: boolean
): Promise<SendResult> {
  try {
    const { status } = await transport({
      url,
      body,
      headers: { "content-type": "application/json", "user-agent": "Waylo-Commerce-Automations/1", ...headers },
      pinned,
    })
    if (status >= 200 && status < 300) {
      return { ok: true, response_status: status }
    }
    return failure(`The endpoint answered ${status}.`, {
      response_status: status,
      retryable: status < 300 || status >= 400,
    })
  } catch (error) {
    return failure(`The request failed: ${errorMessage(error)}`)
  }
}

export async function sendWebhook({
  url,
  secret,
  deliveryId,
  payload,
  now,
  transport = nodeTransport,
  allowPrivate = false,
  resolve,
}: {
  url: string
  secret: string
  deliveryId: string
  payload: AutomationWebhookPayload
  now: Date
  transport?: Transport
  allowPrivate?: boolean
  resolve?: Resolver
}): Promise<SendResult> {
  const check = await checkOutboundUrl(url, { allowPrivate, resolve })
  if (!check.ok) {
    return failure(check.reason, { retryable: false })
  }
  const body = JSON.stringify(payload)
  const timestamp = Math.floor(now.getTime() / 1000)
  return post(
    transport,
    check.url,
    body,
    {
      "webhook-id": deliveryId,
      "webhook-timestamp": String(timestamp),
      "webhook-signature": signWebhook({ secret, id: deliveryId, timestamp, body }),
    },
    !allowPrivate
  )
}

export const isSlackWebhookUrl = (raw: string): boolean => {
  try {
    const url = new URL(raw)
    return url.protocol === "https:" && url.hostname === SLACK_HOST && !url.username && !url.password
  } catch {
    return false
  }
}

export async function sendSlack({
  webhookUrl,
  text,
  payload,
  transport = nodeTransport,
}: {
  webhookUrl: string
  text: string
  payload: AutomationWebhookPayload
  transport?: Transport
}): Promise<SendResult> {
  if (!isSlackWebhookUrl(webhookUrl)) {
    return failure("The Slack URL must be a https://hooks.slack.com/ incoming webhook.", { retryable: false })
  }
  const message = renderTemplate(text, payload, escapeSlackText)
  return post(transport, new URL(webhookUrl), JSON.stringify({ text: message }), {}, true)
}

export type EmailNotification = {
  to: string
  channel: "email"
  template: string
  trigger_type: string
  resource_id: string
  idempotency_key: string
  data: Record<string, unknown>
}

export async function sendEmail({
  to,
  template,
  payload,
  idempotencyKey,
  createNotifications,
}: {
  to: string[]
  template: string
  payload: AutomationWebhookPayload
  idempotencyKey: string
  createNotifications: (notifications: EmailNotification[]) => Promise<unknown>
}): Promise<SendResult> {
  if (!to.length || !template) {
    return failure("The email action needs recipients and a template.", { retryable: false })
  }
  const resourceId = typeof payload.data.id === "string" ? payload.data.id : payload.id
  try {
    await createNotifications(
      to.map((recipient, index) => ({
        to: recipient,
        channel: "email",
        template,
        trigger_type: payload.type,
        resource_id: resourceId,
        idempotency_key: `${idempotencyKey}:${index}`,
        data: { ...payload },
      }))
    )
    return { ok: true, response_status: null }
  } catch (error) {
    return failure(`The email provider refused it: ${errorMessage(error)}`)
  }
}
