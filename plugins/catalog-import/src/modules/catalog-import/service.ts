import type { SqlEntityManager } from "@medusajs/framework/mikro-orm/knex"
import type { Context } from "@medusajs/framework/types"
import {
  InjectManager,
  InjectTransactionManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"
import type { ImportCounts, ImportProductOutcome } from "@waylo-commerce/types"
import Import from "./models/import"
import ImportFile from "./models/import-file"
import ImportProduct from "./models/import-product"
import type { NewImport, Preview } from "./types"

type NewPreview = NewImport & { content: string; preview: Preview }

export type ProductOutcome = {
  outcome: Exclude<ImportProductOutcome, "pending">
  reason: string | null
  product_id: string | null
  warnings: string[]
}

export type EndStatus = "completed" | "canceled" | "failed"

const CountRows = z.array(
  z.object({
    action: z.enum(["create", "update", "skip", "error"]),
    outcome: z.enum(["pending", "created", "updated", "skipped", "failed"]),
    count: z.coerce.number(),
  }),
)

// The transaction when there is one: getKnex() alone returns the connection's base knex, outside the transaction.
function knexOf(sharedContext: Context<SqlEntityManager>) {
  const manager = sharedContext.transactionManager ?? sharedContext.manager
  const knex = manager?.getTransactionContext() ?? manager?.getKnex()
  if (!knex) {
    throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "No database connection for the import module")
  }
  return knex
}

class ImportModuleService extends MedusaService({
  Import,
  ImportFile,
  ImportProduct,
}) {
  @InjectManager()
  async createImportPreview(data: NewPreview, @MedusaContext() sharedContext: Context = {}): Promise<string> {
    return this.createImportPreview_(data, sharedContext)
  }

  @InjectManager()
  async replaceImportPreview(
    id: string,
    preview: Preview,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<void> {
    await this.replaceImportPreview_(id, preview, sharedContext)
  }

  @InjectTransactionManager()
  protected async createImportPreview_(
    data: NewPreview,
    @MedusaContext() sharedContext: Context = {},
  ): Promise<string> {
    const { content, preview, ...settings } = data
    const { rows, ...fields } = preview
    const [created] = await this.createImports([{ ...settings, ...fields }], sharedContext)
    await this.createImportFiles([{ content, import_id: created.id }], sharedContext)
    await this.createImportProducts(
      rows.map((row) => ({ ...row, import_id: created.id })),
      sharedContext,
    )
    return created.id
  }

  @InjectTransactionManager()
  protected async replaceImportPreview_(
    id: string,
    preview: Preview,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<void> {
    const { rows, ...fields } = preview
    // Guarded like the run-state changes, so a mapping change can't land on an import being confirmed.
    const knex = knexOf(sharedContext)
    const editable = await knex("import")
      .where({ id })
      .whereIn("status", ["mapping", "previewed"])
      .whereNull("deleted_at")
      .update({ updated_at: knex.fn.now() })
    if (!editable) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only an import that hasn't run can change its mapping")
    }
    const existing = await this.listImportProducts({ import_id: id }, { select: ["id"] }, sharedContext)
    await this.deleteImportProducts(
      existing.map(({ id: rowId }) => rowId),
      sharedContext,
    )
    await this.createImportProducts(
      rows.map((row) => ({ ...row, import_id: id })),
      sharedContext,
    )
    await this.updateImports([{ id, ...fields }], sharedContext)
  }

  @InjectManager()
  async removeImportProducts(
    id: string,
    productIds: string[],
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<string[]> {
    return this.removeImportProducts_(id, productIds, sharedContext)
  }

  // Guarded by status like a mapping change, so a product can't leave an import that is already running.
  @InjectTransactionManager()
  protected async removeImportProducts_(
    id: string,
    productIds: string[],
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<string[]> {
    const knex = knexOf(sharedContext)
    const editable = await knex("import")
      .where({ id, status: "previewed" })
      .whereNull("deleted_at")
      .update({ updated_at: knex.fn.now() })
    if (!editable) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Products can only be removed before the import runs")
    }
    // The rows are only a preview of the file, so they are deleted outright.
    const removed: { id: string }[] = await knex("import_product")
      .where({ import_id: id })
      .whereIn("id", productIds)
      .whereNull("deleted_at")
      .delete()
      .returning("id")
    await this.refreshCounts(knex, id)
    return removed.map((row) => row.id)
  }

  // Each run-state change is one transaction guarded by the current status, so a cancel racing the runner, or two
  // confirms at once, can't both win. The partial unique index on running makes a second running import fail.
  @InjectManager()
  async startImport(id: string, @MedusaContext() sharedContext: Context<SqlEntityManager> = {}): Promise<boolean> {
    return this.startImport_(id, sharedContext)
  }

  @InjectManager()
  async endImport(
    id: string,
    status: EndStatus,
    reason: string | null,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<boolean> {
    return this.endImport_(id, status, reason, sharedContext)
  }

  @InjectManager()
  async recordImportOutcome(
    importId: string,
    rowId: string,
    data: ProductOutcome,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<void> {
    await this.recordImportOutcome_(importId, rowId, data, sharedContext)
  }

  // Marks a worker as making progress, so the stale rule only fires when no worker holds the import.
  @InjectManager()
  async touchImport(id: string, @MedusaContext() sharedContext: Context<SqlEntityManager> = {}): Promise<void> {
    const knex = knexOf(sharedContext)
    await knex("import")
      .where({ id, status: "running" })
      .whereNull("deleted_at")
      .update({ progressed_at: knex.fn.now(), updated_at: knex.fn.now() })
  }

  @InjectTransactionManager()
  protected async startImport_(
    id: string,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<boolean> {
    const knex = knexOf(sharedContext)
    const started = await knex("import")
      .where({ id, status: "previewed" })
      .whereNull("deleted_at")
      .update({ status: "running", confirmed_at: knex.fn.now(), progressed_at: knex.fn.now(), updated_at: knex.fn.now() })
    if (!started) {
      return false
    }
    const rows = knex("import_product").where({ import_id: id, outcome: "pending" }).whereNull("deleted_at")
    await rows.clone().where({ action: "error" }).update({ outcome: "failed", updated_at: knex.fn.now() })
    await rows.clone().where({ action: "skip" }).update({ outcome: "skipped", updated_at: knex.fn.now() })
    await this.refreshCounts(knex, id)
    return true
  }

  @InjectTransactionManager()
  protected async endImport_(
    id: string,
    status: EndStatus,
    reason: string | null,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<boolean> {
    const knex = knexOf(sharedContext)
    const ended = await knex("import")
      .where({ id, status: "running" })
      .whereNull("deleted_at")
      .update({
        status,
        finished_at: knex.fn.now(),
        last_error: status === "failed" ? reason : null,
        updated_at: knex.fn.now(),
      })
    if (!ended) {
      return false
    }
    await knex("import_product")
      .where({ import_id: id, outcome: "pending" })
      .whereNull("deleted_at")
      .update(
        status === "failed"
          ? { outcome: "failed", reason, updated_at: knex.fn.now() }
          : { outcome: "skipped", reason: "The import was canceled", updated_at: knex.fn.now() },
      )
    await this.refreshCounts(knex, id)
    // The file can hold cost prices and supplier data; nothing needs it once the import has ended.
    await knex("import_file").where({ import_id: id }).delete()
    return true
  }

  @InjectTransactionManager()
  protected async recordImportOutcome_(
    importId: string,
    rowId: string,
    data: ProductOutcome,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<void> {
    const knex = knexOf(sharedContext)
    // A product the workflow saved is always recorded, even when a cancel marked its row while it was being imported.
    const saved = data.outcome === "created" || data.outcome === "updated"
    const row = knex("import_product").where({ id: rowId, import_id: importId }).whereNull("deleted_at")
    await (saved ? row : row.where({ outcome: "pending" })).update({
        outcome: data.outcome,
        reason: data.reason,
        product_id: data.product_id,
        warnings: JSON.stringify(data.warnings),
        updated_at: knex.fn.now(),
      })
    await knex("import")
      .where({ id: importId })
      .whereNull("deleted_at")
      .update({ progressed_at: knex.fn.now(), updated_at: knex.fn.now() })
    await this.refreshCounts(knex, importId)
  }

  private async refreshCounts(knex: ReturnType<typeof knexOf>, id: string): Promise<void> {
    const rows = CountRows.parse(
      await knex("import_product")
        .select("action", "outcome")
        .count({ count: "*" })
        .where({ import_id: id })
        .whereNull("deleted_at")
        .groupBy("action", "outcome"),
    )
    const counts: ImportCounts = {
      total: 0, create: 0, update: 0, skip: 0, error: 0, created: 0, updated: 0, skipped: 0, failed: 0,
    }
    for (const row of rows) {
      const count = row.count
      counts.total += count
      counts[row.action] += count
      if (row.outcome !== "pending") {
        counts[row.outcome] += count
      }
    }
    await knex("import").where({ id }).update({ counts: JSON.stringify(counts) })
  }
}

export default ImportModuleService
