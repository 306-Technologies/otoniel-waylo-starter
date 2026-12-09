import type { MedusaContainer } from "@medusajs/framework/types"
import { IMPORT_MODULE } from "../modules/catalog-import"
import type ImportModuleService from "../modules/catalog-import/service"

export const STALE_AFTER_DAYS = 7

export async function listStaleImportIds(container: MedusaContainer, now: Date): Promise<string[]> {
  const before = new Date(now.getTime() - STALE_AFTER_DAYS * 24 * 60 * 60 * 1000)
  const stale = await container
    .resolve<ImportModuleService>(IMPORT_MODULE)
    .listImports({ status: ["mapping", "previewed"], created_at: { $lt: before } }, { select: ["id"], take: 100 })
  return stale.map(({ id }) => id)
}
