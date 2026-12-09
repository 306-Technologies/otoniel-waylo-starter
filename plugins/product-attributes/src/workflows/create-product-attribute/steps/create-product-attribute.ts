import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { AttributeType } from "../../../attributes/values"
import { productAttributeService } from "../../shared-steps/product-attribute-service"

export type CreateProductAttributeInput = {
  handle: string
  label: string
  type: AttributeType
  unit?: string | null
  is_filterable: boolean
  is_visible: boolean
  rank: number
  options?: { value: string; rank?: number }[]
}

export const createProductAttributeStep = createStep(
  "create-product-attribute",
  async (input: CreateProductAttributeInput, { container }) => {
    const service = productAttributeService(container)
    const [taken] = await service.listProductAttributes({ handle: input.handle }, { select: ["id"] })
    if (taken) {
      throw new MedusaError(
        MedusaError.Types.DUPLICATE_ERROR,
        `A product attribute with handle "${input.handle}" already exists.`
      )
    }
    const attribute = await service.createProductAttributes({
      handle: input.handle,
      label: input.label,
      type: input.type,
      unit: input.type === "number" ? input.unit || null : null,
      is_filterable: input.is_filterable,
      is_visible: input.is_visible,
      rank: input.rank,
    })
    return new StepResponse({ id: attribute.id }, attribute.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await productAttributeService(container).deleteProductAttributes(id)
  }
)
