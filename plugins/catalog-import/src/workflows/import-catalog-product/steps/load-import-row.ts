import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { lookUpCatalog } from "../../../import/catalog-lookup"
import { planProduct } from "../../../import/plan"
import type { SourceProduct } from "../../../import/types"
import { IMPORT_MODULE } from "../../../modules/catalog-import"
import type ImportModuleService from "../../../modules/catalog-import/service"

export type LoadedRow = {
  product: SourceProduct
  product_id: string | null
  currency_code: string
  sales_channel_id: string
  stock_location_id: string | null
}

// The catalog can change between preview and run, so the product is matched again here (ADR 0022).
export const loadImportRowStep = createStep(
  "load-import-row",
  async (input: { import_id: string; row_id: string }, { container }) => {
    const service = container.resolve<ImportModuleService>(IMPORT_MODULE)
    const [settings] = await service.listImports(
      { id: input.import_id },
      { select: ["currency_code", "sales_channel_id", "stock_location_id"] },
    )
    const [row] = await service.listImportProducts(
      { id: input.row_id, import_id: input.import_id },
      { select: ["id", "rows", "data"] },
    )
    if (!settings || !row?.data) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import row ${input.row_id} has no product to import`)
    }
    const lookup = await lookUpCatalog(container, [{ kind: "product", rows: row.rows, product: row.data, warnings: [] }])
    const plan = planProduct(row.data, lookup)
    if (plan.action === "error") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, plan.reason ?? "The product no longer matches one product")
    }
    return new StepResponse<LoadedRow>({
      product: row.data,
      product_id: plan.product_id,
      currency_code: settings.currency_code,
      sales_channel_id: settings.sales_channel_id,
      stock_location_id: settings.stock_location_id,
    })
  },
)
