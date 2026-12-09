import {
  createHash,
  createPrivateKey,
  createPublicKey,
  type KeyObject,
} from "node:crypto"
import { MedusaError } from "@medusajs/framework/utils"

export type BuyerIdentityJwk = {
  kty: "EC"
  crv: "P-256"
  x: string
  y: string
  kid: string
  alg: "ES256"
  use: "sig"
}

export type BuyerIdentityConfig = {
  privateKey: KeyObject
  publicJwk: BuyerIdentityJwk
  issuer: string
  audience: string
}

type Env = Readonly<Record<string, string | undefined>>

export const DEFAULT_BUYER_IDENTITY_AUDIENCE = "waylo-commerce"

const invalid = (message: string) =>
  new MedusaError(MedusaError.Types.INVALID_DATA, message)

function loadPrivateKey(pem: string): KeyObject {
  let key: KeyObject
  try {
    // Env files often hold a PEM on one line with escaped newlines.
    key = createPrivateKey(pem.replace(/\\n/g, "\n"))
  } catch {
    throw invalid("BUYER_IDENTITY_PRIVATE_KEY is not a valid PEM private key")
  }
  if (
    key.asymmetricKeyType !== "ec" ||
    key.asymmetricKeyDetails?.namedCurve !== "prime256v1"
  ) {
    throw invalid("BUYER_IDENTITY_PRIVATE_KEY must be an EC P-256 key")
  }
  return key
}

function toPublicJwk(privateKey: KeyObject): BuyerIdentityJwk {
  const { x, y } = createPublicKey(privateKey).export({ format: "jwk" })
  if (!x || !y) {
    throw invalid("BUYER_IDENTITY_PRIVATE_KEY has no public point")
  }
  // RFC 7638 thumbprint, so the kid changes whenever the key does.
  const kid = createHash("sha256")
    .update(JSON.stringify({ crv: "P-256", kty: "EC", x, y }))
    .digest("base64url")
  return { kty: "EC", crv: "P-256", x, y, kid, alg: "ES256", use: "sig" }
}

// With no key set the feature is off. Anything else that is wrong throws, and
// messages name the variables, never their values.
export function buyerIdentityConfig(
  env: Env = process.env,
): BuyerIdentityConfig | null {
  const pem = env.BUYER_IDENTITY_PRIVATE_KEY?.trim()
  if (!pem) return null
  const issuer = env.BUYER_IDENTITY_ISSUER?.trim()
  if (!issuer) {
    throw invalid(
      "BUYER_IDENTITY_PRIVATE_KEY is set but BUYER_IDENTITY_ISSUER is not",
    )
  }
  const privateKey = loadPrivateKey(pem)
  return {
    privateKey,
    publicJwk: toPublicJwk(privateKey),
    issuer,
    audience:
      env.BUYER_IDENTITY_AUDIENCE?.trim() || DEFAULT_BUYER_IDENTITY_AUDIENCE,
  }
}

let loaded: BuyerIdentityConfig | null | undefined

export function loadBuyerIdentityConfig(
  env: Env = process.env,
): BuyerIdentityConfig | null {
  loaded = buyerIdentityConfig(env)
  return loaded
}

// The startup loader has already refused a bad config, so a request only ever
// sees "on" or "off". Never surface config errors here: the JWKS route is public.
export function requireBuyerIdentityConfig(): BuyerIdentityConfig {
  if (loaded === undefined) {
    try {
      loaded = buyerIdentityConfig()
    } catch {
      loaded = null
    }
  }
  if (!loaded) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      "Buyer identity tokens are not configured",
    )
  }
  return loaded
}
