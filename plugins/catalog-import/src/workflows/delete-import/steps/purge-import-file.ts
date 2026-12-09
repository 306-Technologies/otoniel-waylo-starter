import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

// The file can hold cost prices and supplier data, so it is removed for good, not soft-deleted. The last step,
// with nothing after it to fail, so it has no compensation.
export const purgeImportFileStep = createStep("purge-import-file", async (id: string, { container }) => {
  const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
  const files = await service.listImportFiles({ import_id: id }, { select: ["id"], withDeleted: true })
  await service.deleteImportFiles(files.map((file) => file.id))
  return new StepResponse(undefined)
})
