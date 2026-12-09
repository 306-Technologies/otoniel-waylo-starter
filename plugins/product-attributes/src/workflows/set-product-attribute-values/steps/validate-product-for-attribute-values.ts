import type { IProductModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

export const validateProductForAttributeValuesStep = createStep(
  "validate-product-for-attribute-values",
  async (productId: string, { container }) => {
    const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
    const [product] = await products.listProducts({ id: productId }, { select: ["id"] })
    if (!product) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product with id ${productId} was not found`)
    }
    return new StepResponse(product.id)
  }
)
