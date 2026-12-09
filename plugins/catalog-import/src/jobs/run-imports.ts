import type { MedusaContainer } from "@medusajs/framework/types"
import { runRunningImports } from "../import/run-import"

const BUDGET_MS = 50_000

// Advances running imports every minute; also how an import resumes after a restart.
export default async function runImportsJob(container: MedusaContainer) {
  await runRunningImports(container, BUDGET_MS, new Date())
}

export const config = {
  name: "run-imports",
  schedule: "* * * * *",
}
