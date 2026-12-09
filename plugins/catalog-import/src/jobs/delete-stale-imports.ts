import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { listStaleImportIds } from "../import/stale-imports"
import { deleteImportWorkflow } from "../workflows/delete-import"

// Imports left in mapping or preview for 7 days are deleted with their file (ADR 0022).
export default async function deleteStaleImportsJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  for (const id of await listStaleImportIds(container, new Date())) {
    try {
      await deleteImportWorkflow(container).run({ input: id })
      logger.info(`[import:cleanup-job] Deleted stale import ${id}`)
    } catch (error) {
      const cause = error instanceof Error ? error : new Error(String(error))
      logger.error(`[import:cleanup-job] Couldn't delete stale import ${id}`, cause)
    }
  }
}

export const config = {
  name: "delete-stale-imports",
  schedule: "17 * * * *",
}
