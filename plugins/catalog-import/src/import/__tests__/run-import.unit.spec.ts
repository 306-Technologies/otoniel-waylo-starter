import { asValue } from "@medusajs/framework/awilix"
import { ContainerRegistrationKeys, createMedusaContainer, MedusaError, Modules } from "@medusajs/framework/utils"
import { IMPORT_MODULE } from "../../modules/catalog-import"
import { runRunningImports, STALE_AFTER_MS } from "../run-import"

type Job = (signal: AbortSignal) => Promise<void>

const NOW = new Date("2026-11-20T12:00:00Z")

function setup(execute: (job: Job) => Promise<void>, progressedAt: Date) {
  const service = {
    listImports: jest.fn(async (filters: { status?: string; id?: string }) =>
      filters.status ? [{ id: "imp_1", progressed_at: progressedAt }] : [{ status: "canceled" }],
    ),
    touchImport: jest.fn(async () => undefined),
    endImport: jest.fn(async () => undefined),
  }
  const logger = { info: jest.fn(), warn: jest.fn(), error: jest.fn() }
  const container = createMedusaContainer()
  container.register({
    [IMPORT_MODULE]: asValue(service),
    [Modules.LOCKING]: asValue({ execute: (_key: string, job: Job) => execute(job) }),
    [ContainerRegistrationKeys.LOGGER]: asValue(logger),
  })
  return { container, service, logger }
}

const held = async () => {
  throw new MedusaError(MedusaError.Types.CONFLICT, "Timed-out acquiring lock.")
}
const recent = new Date(NOW.getTime() - 60_000)
const stale = new Date(NOW.getTime() - STALE_AFTER_MS - 60_000)

describe("runRunningImports", () => {
  it("leaves an import alone while another worker holds its lock and makes progress", async () => {
    const { container, service, logger } = setup(held, recent)

    await runRunningImports(container, 1000, NOW)

    expect(service.endImport).not.toHaveBeenCalled()
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it("fails an import whose lock is held without progress for 30 minutes", async () => {
    const { container, service } = setup(held, stale)

    await runRunningImports(container, 1000, NOW)

    expect(service.endImport).toHaveBeenCalledWith("imp_1", "failed", expect.any(String))
  })

  it("warns about an unexpected lock error without failing the import", async () => {
    const { container, service, logger } = setup(async () => {
      throw new Error("Redis is down")
    }, recent)

    await runRunningImports(container, 1000, NOW)

    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("Redis is down"))
    expect(service.endImport).not.toHaveBeenCalled()
  })

  it("marks the import as progressing once it takes the lock", async () => {
    const { container, service } = setup((job) => job(new AbortController().signal), stale)

    await runRunningImports(container, 1000, NOW)

    expect(service.touchImport).toHaveBeenCalledWith("imp_1")
    expect(service.listImports).toHaveBeenCalledWith({ id: "imp_1" }, { select: ["status"] })
    expect(service.endImport).not.toHaveBeenCalled()
  })

  it("stops importing when the lock is lost", async () => {
    const lost = new AbortController()
    lost.abort()
    const { container, service, logger } = setup(async (job) => {
      await job(lost.signal)
      throw new MedusaError(MedusaError.Types.CONFLICT, "Lost the lock")
    }, recent)

    await runRunningImports(container, 1000, NOW)

    expect(service.touchImport).toHaveBeenCalled()
    expect(service.listImports).toHaveBeenCalledTimes(1)
    expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining("lost its lock"))
    expect(logger.error).not.toHaveBeenCalled()
  })
})
