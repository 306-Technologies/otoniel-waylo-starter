import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { planValueChanges, type ValueEntry } from "../../../attributes/plan-values"
import type { AttributeForValue } from "../../../attributes/values"
import { productAttributeService } from "../../shared-steps/product-attribute-service"

export type SetProductAttributeValuesInput = {
  product_id: string
  values: ValueEntry[]
}

export const planProductAttributeValuesStep = createStep(
  "plan-product-attribute-values",
  async ({ product_id, values }: SetProductAttributeValuesInput, { container }) => {
    const service = productAttributeService(container)
    const attributeIds = values.map((entry) => entry.attribute_id)
    const [attributes, existing] = await Promise.all([
      service.listProductAttributes({ id: attributeIds }, { relations: ["options"] }),
      service.listProductAttributeValues(
        { product_id, attribute_id: attributeIds },
        { select: ["id", "attribute_id"] }
      ),
    ])
    const byId = new Map<string, AttributeForValue>(
      attributes.map((attribute) => [
        attribute.id,
        {
          label: attribute.label,
          type: attribute.type,
          options: attribute.options.map((option) => ({ id: option.id, value: option.value, rank: option.rank })),
        },
      ])
    )
    const plan = planValueChanges(
      values,
      byId,
      new Map(existing.map((value) => [value.attribute_id, value.id]))
    )
    if (!plan.ok) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, plan.message)
    }
    return new StepResponse({ product_id, upserts: plan.upserts, removals: plan.removals })
  }
)
