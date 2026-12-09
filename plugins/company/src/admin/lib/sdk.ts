import Medusa from "@medusajs/js-sdk"

// Session-auth SDK for admin extensions. The admin is served by the same
// server, so "/" reaches the API.
export const sdk = new Medusa({
  baseUrl: import.meta.env.VITE_BACKEND_URL || "/",
  auth: { type: "session" },
})
