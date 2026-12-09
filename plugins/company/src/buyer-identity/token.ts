import { randomUUID } from "node:crypto"
import { generateJwtToken } from "@medusajs/framework/utils"
import type { CompanyMembership } from "@waylo-commerce/types"
import type { BuyerIdentityConfig, BuyerIdentityJwk } from "./config"

export const BUYER_IDENTITY_TTL_SECONDS = 15 * 60

export type BuyerIdentityClaims = {
  company_id: string | null
  employee_id: string | null
  role: CompanyMembership["role"] | null
  employee_status: CompanyMembership["status"] | null
  company_status: CompanyMembership["company_status"] | null
}

export type IssuedBuyerIdentityToken = { token: string; expires_at: string }

export function buyerIdentityClaims(
  membership: CompanyMembership | null,
): BuyerIdentityClaims {
  const acting =
    membership?.status === "active" && membership.company_status === "active"
      ? membership
      : null
  return {
    company_id: acting?.company_id ?? null,
    employee_id: acting?.employee_id ?? null,
    role: acting?.role ?? null,
    employee_status: membership?.status ?? null,
    company_status: membership?.company_status ?? null,
  }
}

export function issueBuyerIdentityToken(
  config: BuyerIdentityConfig,
  input: { customer_id: string; membership: CompanyMembership | null },
  now: Date = new Date(),
): IssuedBuyerIdentityToken {
  const iat = Math.floor(now.getTime() / 1000)
  const token = generateJwtToken(
    { ...buyerIdentityClaims(input.membership), iat },
    {
      secret: config.privateKey,
      expiresIn: BUYER_IDENTITY_TTL_SECONDS,
      jwtOptions: {
        algorithm: "ES256",
        keyid: config.publicJwk.kid,
        issuer: config.issuer,
        audience: config.audience,
        subject: input.customer_id,
        jwtid: randomUUID(),
      },
    },
  )
  return {
    token,
    expires_at: new Date(
      (iat + BUYER_IDENTITY_TTL_SECONDS) * 1000,
    ).toISOString(),
  }
}

export function buyerIdentityJwks(config: BuyerIdentityConfig): {
  keys: BuyerIdentityJwk[]
} {
  return { keys: [config.publicJwk] }
}
