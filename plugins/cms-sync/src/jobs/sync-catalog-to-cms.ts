import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { runCmsSyncJob } from "../cms-sync/job"

export default async function syncCatalogToCmsJob(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { pages, selected, done, failed } = await runCmsSyncJob(container)
  if (pages || selected) {
    logger.info(
      `[cms-sync:job] Done pages=${pages} selected=${selected} done=${done} failed=${failed}`,
    )
  }
}

export const config = {
  name: "sync-catalog-to-cms",
  schedule: "* * * * *",
}
