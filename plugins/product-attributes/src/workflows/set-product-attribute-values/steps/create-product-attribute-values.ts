import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ValueUpsert } from "../../../attributes/plan-values"
import { productAttributeService } from "../../shared-steps/product-attribute-service"

export const createProductAttributeValuesStep = createStep(
  "create-product-attribute-values",
  async ({ product_id, upserts }: { product_id: string; upserts: ValueUpsert[] }, { container }) => {
    const toCreate = upserts.filter((upsert) => upsert.id === null)
    if (!toCreate.length) {
      return new StepResponse(0, [])
    }
    const created = await productAttributeService(container).createProductAttributeValues(
      toCreate.map((upsert) => ({
        product_id,
        attribute_id: upsert.attribute_id,
        text_value: upsert.text_value,
        number_value: upsert.number_value,
        boolean_value: upsert.boolean_value,
        option_ids: upsert.option_ids,
      }))
    )
    return new StepResponse(
      created.length,
      created.map((row) => row.id)
    )
  },
  async (created, { container }) => {
    if (!created?.length) {
      return
    }
    await productAttributeService(container).deleteProductAttributeValues(created)
  }
)
