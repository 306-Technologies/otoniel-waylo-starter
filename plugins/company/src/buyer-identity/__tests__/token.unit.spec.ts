import {
  createPublicKey,
  generateKeyPairSync,
  type KeyObject,
} from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"
import type { CompanyMembership } from "@waylo-commerce/types"
import jwt, { type JwtPayload } from "jsonwebtoken"
import {
  buyerIdentityConfig,
  DEFAULT_BUYER_IDENTITY_AUDIENCE,
  requireBuyerIdentityConfig,
  type BuyerIdentityConfig,
} from "../config"
import {
  BUYER_IDENTITY_TTL_SECONDS,
  buyerIdentityJwks,
  issueBuyerIdentityToken,
} from "../token"

const ISSUER = "https://api.store.test"

const pemKey = (curve: string) =>
  generateKeyPairSync("ec", { namedCurve: curve })
    .privateKey.export({ format: "pem", type: "pkcs8" })
    .toString()

const configFor = (pem: string): BuyerIdentityConfig => {
  const config = buyerIdentityConfig({
    BUYER_IDENTITY_PRIVATE_KEY: pem,
    BUYER_IDENTITY_ISSUER: ISSUER,
  })
  if (!config) throw new Error("expected a config")
  return config
}

const member: CompanyMembership = {
  company_id: "comp_1",
  employee_id: "emp_1",
  role: "buyer",
  status: "active",
  company_status: "active",
  permissions: ["shop"],
}

// What a connected service does: fetch the key set, pick the key by kid.
const keyFromJwks = (config: BuyerIdentityConfig, token: string): KeyObject => {
  const decoded = jwt.decode(token, { complete: true })
  const jwk = buyerIdentityJwks(config).keys.find(
    (key) => key.kid === decoded?.header.kid,
  )
  if (!jwk) throw new Error("no key for kid")
  return createPublicKey({ key: jwk, format: "jwk" })
}

const verify = (config: BuyerIdentityConfig, token: string): JwtPayload => {
  const payload = jwt.verify(token, keyFromJwks(config, token), {
    algorithms: ["ES256"],
    issuer: ISSUER,
    audience: DEFAULT_BUYER_IDENTITY_AUDIENCE,
  })
  if (typeof payload === "string") throw new Error("expected claims")
  return payload
}

const failure = (fn: () => unknown) => {
  try {
    fn()
  } catch (error) {
    if (error instanceof MedusaError) {
      return { type: error.type, message: error.message }
    }
    throw error
  }
  throw new Error("expected a MedusaError")
}

const configError = (env: Record<string, string>) =>
  failure(() => buyerIdentityConfig(env)).message

describe("buyer identity token", () => {
  const config = configFor(pemKey("prime256v1"))

  it("issues a token that verifies with the published key", () => {
    const now = new Date()
    const { token, expires_at } = issueBuyerIdentityToken(
      config,
      { customer_id: "cus_1", membership: member },
      now,
    )

    expect(jwt.decode(token, { complete: true })?.header).toEqual({
      alg: "ES256",
      typ: "JWT",
      kid: config.publicJwk.kid,
    })
    const claims = verify(config, token)
    expect(claims).toMatchObject({
      iss: ISSUER,
      aud: DEFAULT_BUYER_IDENTITY_AUDIENCE,
      sub: "cus_1",
      company_id: "comp_1",
      employee_id: "emp_1",
      role: "buyer",
      employee_status: "active",
      company_status: "active",
    })
    expect(claims.jti).toEqual(expect.any(String))
    expect(claims.exp).toBe(
      Math.floor(now.getTime() / 1000) + BUYER_IDENTITY_TTL_SECONDS,
    )
    expect(new Date(expires_at).getTime() / 1000).toBe(claims.exp)
  })

  it("sends null company claims for a customer without a company", () => {
    const { token } = issueBuyerIdentityToken(config, {
      customer_id: "cus_2",
      membership: null,
    })

    expect(verify(config, token)).toMatchObject({
      sub: "cus_2",
      company_id: null,
      employee_id: null,
      role: null,
      employee_status: null,
      company_status: null,
    })
  })

  it.each([
    ["an invited employee", { status: "invited" }],
    ["a pending company", { company_status: "pending" }],
    ["a suspended company", { company_status: "suspended" }],
  ] as const)("leaves out the company for %s but keeps the statuses", (_, change) => {
    const membership = { ...member, ...change }
    const { token } = issueBuyerIdentityToken(config, {
      customer_id: "cus_1",
      membership,
    })

    expect(verify(config, token)).toMatchObject({
      company_id: null,
      employee_id: null,
      role: null,
      employee_status: membership.status,
      company_status: membership.company_status,
    })
  })

  it("rejects an expired token", () => {
    const issuedAt = new Date(
      Date.now() - (BUYER_IDENTITY_TTL_SECONDS + 60) * 1000,
    )
    const { token } = issueBuyerIdentityToken(
      config,
      { customer_id: "cus_1", membership: member },
      issuedAt,
    )

    expect(() => verify(config, token)).toThrow(jwt.TokenExpiredError)
  })

  it("rejects a token whose claims were changed", () => {
    const { token } = issueBuyerIdentityToken(config, {
      customer_id: "cus_1",
      membership: member,
    })
    const [header, payload, signature] = token.split(".")
    const claims: Record<string, unknown> = JSON.parse(
      Buffer.from(payload, "base64url").toString(),
    )
    const forged = Buffer.from(
      JSON.stringify({ ...claims, company_id: "comp_other", role: "owner" }),
    ).toString("base64url")

    expect(() => verify(config, `${header}.${forged}.${signature}`)).toThrow(
      "invalid signature",
    )
  })

  it("rejects a token signed with another key under the same kid", () => {
    const other = configFor(pemKey("prime256v1"))
    const { token } = issueBuyerIdentityToken(
      { ...other, publicJwk: config.publicJwk },
      { customer_id: "cus_1", membership: member },
    )

    expect(() => verify(config, token)).toThrow("invalid signature")
  })

  it("rejects an unsigned token", () => {
    const { token } = issueBuyerIdentityToken(config, {
      customer_id: "cus_1",
      membership: member,
    })
    const [, payload] = token.split(".")
    const header = Buffer.from(
      JSON.stringify({ alg: "none", typ: "JWT", kid: config.publicJwk.kid }),
    ).toString("base64url")

    expect(() => verify(config, `${header}.${payload}.`)).toThrow()
  })

  it("publishes only the public key", () => {
    const [key] = buyerIdentityJwks(config).keys

    expect(Object.keys(key).sort()).toEqual(
      ["alg", "crv", "kid", "kty", "use", "x", "y"].sort(),
    )
  })
})

describe("buyerIdentityConfig", () => {
  it("is off without a key", () => {
    expect(buyerIdentityConfig({ BUYER_IDENTITY_ISSUER: ISSUER })).toBeNull()
  })

  it("needs an issuer when a key is set", () => {
    expect(
      configError({ BUYER_IDENTITY_PRIVATE_KEY: pemKey("prime256v1") }),
    ).toContain("BUYER_IDENTITY_ISSUER")
  })

  it("accepts a PEM with escaped newlines and keeps the kid stable", () => {
    const pem = pemKey("prime256v1")
    const escaped = configFor(pem.replace(/\n/g, "\\n"))

    expect(escaped.publicJwk.kid).toBe(configFor(pem).publicJwk.kid)
  })

  it("refuses a key on another curve", () => {
    expect(
      configError({
        BUYER_IDENTITY_PRIVATE_KEY: pemKey("secp384r1"),
        BUYER_IDENTITY_ISSUER: ISSUER,
      }),
    ).toContain("P-256")
  })

  it("refuses something that isn't a key, without echoing it", () => {
    const message = configError({
      BUYER_IDENTITY_PRIVATE_KEY: "not-a-key",
      BUYER_IDENTITY_ISSUER: ISSUER,
    })

    expect(message).toContain("BUYER_IDENTITY_PRIVATE_KEY")
    expect(message).not.toContain("not-a-key")
  })

  // Nothing in this file loads the config first, so this is the first read.
  it("answers only not found at request time, even for a bad config", () => {
    const saved = { ...process.env }
    process.env.BUYER_IDENTITY_PRIVATE_KEY = "not-a-key"
    process.env.BUYER_IDENTITY_ISSUER = ISSUER
    try {
      expect(failure(requireBuyerIdentityConfig)).toEqual({
        type: MedusaError.Types.NOT_FOUND,
        message: "Buyer identity tokens are not configured",
      })
    } finally {
      process.env = saved
    }
  })

  it("uses the configured audience", () => {
    const config = buyerIdentityConfig({
      BUYER_IDENTITY_PRIVATE_KEY: pemKey("prime256v1"),
      BUYER_IDENTITY_ISSUER: ISSUER,
      BUYER_IDENTITY_AUDIENCE: "erp-connector",
    })

    expect(config?.audience).toBe("erp-connector")
  })
})
