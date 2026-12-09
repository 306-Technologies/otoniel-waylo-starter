import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

export const loadImportFileStep = createStep(
  "load-import-file",
  async (id: string, { container }) => {
    const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
    const [found] = await service.listImports({ id }, { select: ["id", "platform", "status", "image_base_url"] })
    if (!found) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${id} was not found`)
    }
    if (found.status !== "mapping" && found.status !== "previewed") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Only an import that hasn't run can change its mapping")
    }
    const [file] = await service.listImportFiles({ import_id: id }, { select: ["content"] })
    if (!file) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "The import's file is no longer kept; upload it again")
    }
    return new StepResponse({ platform: found.platform, content: file.content, image_base_url: found.image_base_url })
  },
)
