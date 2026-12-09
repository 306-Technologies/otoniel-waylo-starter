import { cmsSyncConfig } from "../../../cms-sync/config"

// Fails startup on a CMS sync misconfiguration (a URL without its key, plain http where it isn't
// allowed), instead of on the first event. An unset CMS_SYNC_URL is "off" and passes.
export default async function validateCmsSyncConfig() {
  cmsSyncConfig()
}
