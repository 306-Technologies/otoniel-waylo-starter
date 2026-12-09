import { z } from "@medusajs/framework/zod"
import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import {
  createPublishableKey,
  signUpCustomer,
} from "../helpers/customer-auth"

jest.setTimeout(60 * 1000)

const FailedRequestSchema = z.object({ response: z.object({ status: z.number() }) })

medusaIntegrationTestRunner({
  env: {
    BUYER_IDENTITY_PRIVATE_KEY: "",
    BUYER_IDENTITY_ISSUER: "",
  },
  testSuite: ({ api, getContainer }) => {
    const failedStatus = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: unknown) => FailedRequestSchema.parse(error).response.status
      )

    it("answers 404 on the token route without a signing key", async () => {
      const publishableKey = await createPublishableKey(getContainer())
      const { headers } = await signUpCustomer(api, publishableKey, "off@example.test")

      expect(await failedStatus(api.post("/store/buyer-identity/token", {}, { headers }))).toBe(404)
    })

    it("answers 404 on the key set without a signing key", async () => {
      expect(await failedStatus(api.get("/.well-known/jwks.json"))).toBe(404)
    })
  },
})
