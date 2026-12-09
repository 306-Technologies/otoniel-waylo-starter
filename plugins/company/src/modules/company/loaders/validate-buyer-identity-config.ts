import { loadBuyerIdentityConfig } from "../../../buyer-identity/config"

// Fails startup on a buyer identity misconfiguration (a key without its issuer,
// a key that isn't P-256), instead of on the first request. An unset key is
// "off" and passes.
export default async function validateBuyerIdentityConfig() {
  loadBuyerIdentityConfig()
}
