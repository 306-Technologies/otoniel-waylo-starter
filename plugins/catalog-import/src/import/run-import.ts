import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { IMPORT_MODULE } from "../modules/catalog-import"
import type ImportModuleService from "../modules/catalog-import/service"
import type { ProductOutcome } from "../modules/catalog-import/service"
import { importCatalogProductWorkflow } from "../workflows/import-catalog-product"

export const STALE_AFTER_MS = 30 * 60 * 1000

const reasonOf = (error: unknown): string =>
  error instanceof MedusaError ? error.message : "The product couldn't be saved; check its data in the admin"

// Imports pending products one by one until none are left or the time budget runs out; the job calls it again.
// The import's status is read before each product, so a cancel stops it after the product it is on.
export async function runImport(
  container: MedusaContainer,
  id: string,
  budgetMs: number,
  signal?: AbortSignal,
): Promise<void> {
  const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const end = Date.now() + budgetMs
  while (Date.now() < end && !signal?.aborted) {
    const [current] = await service.listImports({ id }, { select: ["status"] })
    if (current?.status !== "running") {
      return
    }
    const [row] = await service.listImportProducts(
      { import_id: id, outcome: "pending" },
      { select: ["id", "warnings"], order: { position: "ASC" }, take: 1 },
    )
    if (!row) {
      await service.endImport(id, "completed", null)
      logger.info(`[import:run] Completed import ${id}`)
      return
    }
    let outcome: ProductOutcome
    try {
      const { result } = await importCatalogProductWorkflow(container).run({
        input: { import_id: id, row_id: row.id },
      })
      outcome = {
        outcome: result.product_id ? result.outcome : "failed",
        reason: result.product_id ? null : "The product wasn't saved",
        product_id: result.product_id,
        warnings: [...row.warnings, ...result.warnings],
      }
    } catch (error) {
      if (!(error instanceof MedusaError)) {
        logger.error(`[import:run] Product row ${row.id} of import ${id} failed`, error instanceof Error ? error : undefined)
      }
      outcome = { outcome: "failed", reason: reasonOf(error), product_id: null, warnings: row.warnings }
    }
    await service.recordImportOutcome(id, row.id, outcome)
  }
}

// One worker per import at a time. A worker that takes the lock marks the import as progressing first, so an import
// resumes after a restart however long it took; the stale rule only fails an import whose lock another worker holds
// without making progress.
export async function runRunningImports(container: MedusaContainer, budgetMs: number, now: Date): Promise<void> {
  const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
  const locking = container.resolve(Modules.LOCKING)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const running = await service.listImports({ status: "running" }, { select: ["id", "progressed_at"] })
  for (const { id, progressed_at } of running) {
    let ran = false
    let lost = false
    try {
      await locking.execute(
        `import:${id}`,
        async (signal) => {
          ran = true
          try {
            await service.touchImport(id)
            await runImport(container, id, budgetMs, signal)
          } catch (error) {
            logger.error(`[import:run] Import ${id} stopped on an error`, error instanceof Error ? error : undefined)
          }
          lost = signal?.aborted ?? false
        },
        { timeout: 1 },
      )
    } catch (error) {
      if (lost) {
        logger.warn(`[import:run] Import ${id} lost its lock; another worker will resume it`)
        continue
      }
      if (ran) {
        logger.error(`[import:run] Couldn't release import ${id}`, error instanceof Error ? error : undefined)
        continue
      }
      // The work never started, so the error came from taking the lock: another worker has it. Every provider says
      // "Timed-out acquiring lock." (Redis as a CONFLICT), so anything else is a warning.
      if (!(error instanceof Error && error.message.includes("Timed-out acquiring lock"))) {
        logger.warn(`[import:run] Couldn't take the lock for import ${id}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    if (!ran && progressed_at && now.getTime() - new Date(progressed_at).getTime() > STALE_AFTER_MS) {
      await service.endImport(id, "failed", "No progress for 30 minutes; the import stopped")
      logger.warn(`[import:run] Import ${id} made no progress for 30 minutes and was marked failed`)
    }
  }
}
