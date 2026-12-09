import Medusa from "@medusajs/js-sdk"

type ConfigureSdkOptions = {
  baseUrl: string
  authType?: "session" | "jwt"
}

/**
 * The admin is served by the same backend that issued its session cookie, so
 * a same-origin session client works without configuration. Call
 * `configureSdk` only when the admin talks to a different backend URL.
 */
let instance = new Medusa({ baseUrl: "/", auth: { type: "session" } })

export const configureSdk = ({
  baseUrl,
  authType = "session",
}: ConfigureSdkOptions) => {
  instance = new Medusa({ baseUrl, auth: { type: authType } })
}

export const getSdk = () => instance
