import { MedusaError } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

import type { GatewayMethod } from "../../gateways/types"

const OpaqueDataSchema = z.strictObject({
  data_descriptor: z.string().min(1).max(100),
  data_value: z.string().min(1).max(8192),
})

export const SessionInputSchema = z.object({
  session_id: z.string().min(1).optional(),
  opaque_data: OpaqueDataSchema.optional(),
  ach_consent: z
    .strictObject({ text: z.string().trim().min(20).max(2000), accepted: z.literal(true) })
    .optional(),
})

export const GatewayDataSchema = z.object({
  method: z.enum(["card", "ach"]),
  session_id: z.string().nullable(),
  amount: z.string(),
  currency_code: z.literal("usd"),
  opaque_data: OpaqueDataSchema.nullable(),
  ach_consent: z.object({ text: z.string(), accepted_at: z.string() }).nullable(),
  trans_id: z.string().nullable(),
  auth_code: z.string().nullable(),
  account_last4: z.string().nullable(),
  account_type: z.string().nullable(),
  capture_mode: z.enum(["auth_only", "auth_capture"]).nullable(),
  captured_amount: z.string().nullable(),
  voided: z.boolean(),
  refunds: z.array(
    z.object({ key: z.string(), trans_id: z.string().nullable(), amount: z.string(), voided: z.boolean() })
  ),
})

export type GatewayData = z.infer<typeof GatewayDataSchema>

export function checkCurrency(currencyCode: string): "usd" {
  if (currencyCode.toLowerCase() !== "usd") {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "Card and ACH payments are available in USD only")
  }
  return "usd"
}

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" })

export const consentCovers = (text: string, amount: string): boolean =>
  /^I authorize\b/.test(text) && text.includes(USD.format(Number(amount)))

export function newGatewayData(
  method: GatewayMethod,
  amount: string,
  input: Record<string, unknown> | undefined,
  now: Date
): GatewayData {
  const parsed = SessionInputSchema.safeParse(input ?? {})
  if (!parsed.success) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "The payment details are invalid. Enter them again.")
  }
  const { session_id, opaque_data, ach_consent } = parsed.data
  if (method === "ach" && ach_consent && !consentCovers(ach_consent.text, amount)) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      "The bank debit authorization doesn't match the order total. Review it and accept it again."
    )
  }
  return {
    method,
    session_id: session_id ?? null,
    amount,
    currency_code: "usd",
    opaque_data: opaque_data ?? null,
    ach_consent:
      method === "ach" && ach_consent ? { text: ach_consent.text, accepted_at: now.toISOString() } : null,
    trans_id: null,
    auth_code: null,
    account_last4: null,
    account_type: null,
    capture_mode: null,
    captured_amount: null,
    voided: false,
    refunds: [],
  }
}

export function tryReadGatewayData(data: Record<string, unknown> | undefined): GatewayData | null {
  const parsed = GatewayDataSchema.safeParse(data ?? {})
  return parsed.success ? parsed.data : null
}

export function readGatewayData(data: Record<string, unknown> | undefined): GatewayData {
  const parsed = GatewayDataSchema.safeParse(data ?? {})
  if (!parsed.success) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, "This payment has no valid Waylo Pay data")
  }
  return parsed.data
}
