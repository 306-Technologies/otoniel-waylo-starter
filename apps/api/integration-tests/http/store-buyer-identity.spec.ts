import { createPublicKey, generateKeyPairSync, verify } from "node:crypto"
import { z } from "@medusajs/framework/zod"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"
import {
  createPublishableKey,
  signUpCustomer,
} from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

const ISSUER = "https://api.store.test"
const PRIVATE_KEY = generateKeyPairSync("ec", { namedCurve: "prime256v1" })
  .privateKey.export({ format: "pem", type: "pkcs8" })
  .toString()

const JwksSchema = z.object({
  keys: z.array(
    z.object({ kid: z.string(), kty: z.string(), crv: z.string(), x: z.string(), y: z.string() })
  ),
})
type Jwk = z.infer<typeof JwksSchema>["keys"][number]

const FailedRequestSchema = z.object({ response: z.object({ status: z.number() }) })

const decodePart = (part: string): Record<string, unknown> =>
  JSON.parse(Buffer.from(part, "base64url").toString())

// Verifies the way a connected service would: by the kid, against the key set.
const verifyToken = (token: string, keys: Jwk[]) => {
  const [header, payload, signature] = token.split(".")
  const { alg, kid } = decodePart(header)
  const jwk = keys.find((key) => key.kid === kid)
  if (alg !== "ES256" || !jwk) return null
  const valid = verify(
    "sha256",
    Buffer.from(`${header}.${payload}`),
    { key: createPublicKey({ key: jwk, format: "jwk" }), dsaEncoding: "ieee-p1363" },
    Buffer.from(signature, "base64url")
  )
  return valid ? decodePart(payload) : null
}

medusaIntegrationTestRunner({
  env: {
    BUYER_IDENTITY_PRIVATE_KEY: PRIVATE_KEY,
    BUYER_IDENTITY_ISSUER: ISSUER,
  },
  testSuite: ({ api, getContainer }) => {
    let adminHeaders: Record<string, string>
    let publishableKey: string

    beforeEach(async () => {
      adminHeaders = await createAdminHeaders(getContainer())
      publishableKey = await createPublishableKey(getContainer())
    })

    const failedStatus = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: unknown) => FailedRequestSchema.parse(error).response.status
      )

    const jwks = async () => JwksSchema.parse((await api.get("/.well-known/jwks.json")).data).keys

    it("issues a token after sign-in that verifies with the published key", async () => {
      const company = await api.post(
        "/admin/companies",
        { name: "Northwind", email: "buying@northwind.example", status: "active" },
        { headers: adminHeaders }
      )
      const { customerId, headers } = await signUpCustomer(
        api,
        publishableKey,
        "buyer@example.test"
      )
      const employee = await api.post(
        `/admin/companies/${company.data.company.id}/employees`,
        { customer_id: customerId, role: "buyer" },
        { headers: adminHeaders }
      )

      const response = await api.post("/store/buyer-identity/token", {}, { headers })
      const claims = verifyToken(response.data.token, await jwks())

      expect(claims).toMatchObject({
        iss: ISSUER,
        aud: "waylo-commerce",
        sub: customerId,
        company_id: company.data.company.id,
        employee_id: employee.data.employee.id,
        role: "buyer",
      })
      expect(response.headers["cache-control"]).toBe("no-store")
    })

    it("issues a token without company claims for a customer with no company", async () => {
      const { customerId, headers } = await signUpCustomer(
        api,
        publishableKey,
        "solo@example.test"
      )

      const response = await api.post("/store/buyer-identity/token", {}, { headers })

      expect(verifyToken(response.data.token, await jwks())).toMatchObject({
        sub: customerId,
        company_id: null,
        role: null,
      })
    })

    it("refuses a caller who isn't signed in", async () => {
      const status = await failedStatus(
        api.post(
          "/store/buyer-identity/token",
          {},
          { headers: { "x-publishable-api-key": publishableKey } }
        )
      )

      expect(status).toBe(401)
    })

    it("serves the key set without credentials", async () => {
      const response = await api.get("/.well-known/jwks.json")

      expect(response.data.keys).toEqual([
        expect.objectContaining({ kty: "EC", crv: "P-256", alg: "ES256", use: "sig" }),
      ])
      expect(response.data.keys[0]).not.toHaveProperty("d")
    })
  },
})
