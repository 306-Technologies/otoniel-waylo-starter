// Prints the storefront's publishable key for `pnpm waylo:setup`, which reads the marked line.
//
//   npx medusa exec ./src/scripts/print-publishable-key.ts
//
// The first `db:migrate` seeds one key on the default sales channel; this reads it back.
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

type ApiKeyRow = { token: string; revoked_at: Date | string | null }

export default async function printPublishableKey({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "api_key",
    fields: ["token", "revoked_at"],
    filters: { type: "publishable" },
  })
  const keys: ApiKeyRow[] = data
  const key = keys.find((row) => !row.revoked_at)
  if (!key) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, "No publishable key. Run `pnpm db:migrate` first.")
  }
  process.stdout.write(`WAYLO_PUBLISHABLE_KEY=${key.token}\n`)
}
