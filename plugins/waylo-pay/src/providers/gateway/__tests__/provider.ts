import { MedusaError } from "@medusajs/framework/utils"

import { SIGNATURE_KEY } from "../../../gateways/authorize-net/__tests__/fake-authorize-net"
import type { WebhookEventClaim } from "../../../modules/waylo-pay/service"
import {
  AchPaymentProviderService,
  CardPaymentProviderService,
  type GatewayProviderCradle,
  type GatewayProviderOptions,
} from "../service"

export const SESSION_ID = "payses_01TEST000000000000000001"

export const OPTIONS: GatewayProviderOptions = {
  api_login_id: "login",
  transaction_key: "transaction-key",
  signature_key: SIGNATURE_KEY,
  environment: "sandbox",
}

export const OPAQUE = { data_descriptor: "COMMON.ACCEPT.INAPP.PAYMENT", data_value: "nonce" }

export const CONSENT_TEXT =
  "I authorize Test Store to debit the bank account above once for $80.00 for this order, on or after today."

export function setup(options: Partial<GatewayProviderOptions> = {}) {
  const logger = { info: jest.fn(), warn: jest.fn(), debug: jest.fn(), error: jest.fn() }
  const captureAmounts = new Map<string, string>()
  const claims = new Map<string, WebhookEventClaim>()
  const sessions = new Map<string, { status: string; data: Record<string, unknown> | null }>()
  const inbox = {
    claimWebhookEvent: jest.fn(async (claim: WebhookEventClaim) => {
      if ([...claims.values()].some((existing) => existing.notification_id === claim.notification_id)) return null
      const id = `wpwhe_${claims.size + 1}`
      claims.set(id, claim)
      return id
    }),
    releaseWebhookEvent: jest.fn(async (id: string) => {
      claims.delete(id)
    }),
  }
  const cradle: GatewayProviderCradle = {
    logger,
    captureService: {
      retrieve: async (id: string) => {
        const value = captureAmounts.get(id)
        return { raw_amount: value === undefined ? null : { value, precision: 20 } }
      },
    },
    wayloPay: inbox,
    paymentSessionService: {
      retrieve: async (id: string) => {
        const session = sessions.get(id)
        if (!session) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Session ${id} was not found`)
        return session
      },
    },
  }
  return {
    card: new CardPaymentProviderService(cradle, { ...OPTIONS, ...options }),
    ach: new AchPaymentProviderService(cradle, { ...OPTIONS, ...options }),
    logger,
    inbox,
    claims,
    captureAmounts,
    sessions,
  }
}
