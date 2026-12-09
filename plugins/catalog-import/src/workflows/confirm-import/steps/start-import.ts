import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

// Medusa reports the unique index as INVALID_DATA "… already exists."; a raw driver error carries code 23505.
const isUniqueViolation = (error: unknown) =>
  (error instanceof MedusaError && error.type === MedusaError.Types.INVALID_DATA && error.message.endsWith("already exists.")) ||
  (typeof error === "object" && error !== null && "code" in error && error.code === "23505")

// The status change is one guarded statement, and the partial unique index refuses a second running import.
export const startImportStep = createStep(
  "start-import",
  async (id: string, { container }) => {
    const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
    const [found] = await service.listImports({ id }, { select: ["id"] })
    if (!found) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${id} was not found`)
    }
    const started = await service.startImport(id).catch((error: unknown) => {
      throw isUniqueViolation(error)
        ? new MedusaError(MedusaError.Types.NOT_ALLOWED, "Another import is running; wait for it to end")
        : error
    })
    if (!started) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only a previewed import can be run")
    }
    return new StepResponse(undefined)
  },
)
