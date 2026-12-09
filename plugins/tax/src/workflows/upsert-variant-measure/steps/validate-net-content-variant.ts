import type { IProductModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

export const validateNetContentVariantStep = createStep(
  "validate-net-content-variant",
  async (variantId: string, { container }) => {
    const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
    const [variant] = await products.listProductVariants({ id: variantId }, { select: ["id"] })
    if (!variant) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${variantId} was not found`)
    }
    return new StepResponse(variant.id)
  }
)
