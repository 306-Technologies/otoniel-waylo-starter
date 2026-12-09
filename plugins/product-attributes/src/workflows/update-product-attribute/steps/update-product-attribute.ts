import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { productAttributeService, retrieveAttributeOrThrow } from "../../shared-steps/product-attribute-service"

export type UpdateProductAttributeInput = {
  id: string
  label?: string
  unit?: string | null
  is_filterable?: boolean
  is_visible?: boolean
  rank?: number
}

type Previous = {
  id: string
  label: string
  unit: string | null
  is_filterable: boolean
  is_visible: boolean
  rank: number
}

export const updateProductAttributeStep = createStep(
  "update-product-attribute",
  async ({ id, ...fields }: UpdateProductAttributeInput, { container }) => {
    const attribute = await retrieveAttributeOrThrow(container, id)
    if (fields.unit && attribute.type !== "number") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "unit is only accepted for number attributes")
    }
    const previous: Previous = {
      id,
      label: attribute.label,
      unit: attribute.unit,
      is_filterable: attribute.is_filterable,
      is_visible: attribute.is_visible,
      rank: attribute.rank,
    }
    await productAttributeService(container).updateProductAttributes({
      id,
      ...fields,
      ...(fields.unit !== undefined ? { unit: fields.unit || null } : {}),
    })
    return new StepResponse({ id }, previous)
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await productAttributeService(container).updateProductAttributes(previous)
  }
)
