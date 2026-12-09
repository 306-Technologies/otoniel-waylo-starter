import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { ValueUpsert } from "../../../attributes/plan-values"
import { type StoredAttributeValue, storedFromRow } from "../../../attributes/values"
import { productAttributeService } from "../../shared-steps/product-attribute-service"

const fieldsOf = (value: StoredAttributeValue): StoredAttributeValue => ({
  text_value: value.text_value,
  number_value: value.number_value,
  boolean_value: value.boolean_value,
  option_ids: value.option_ids,
})

export const updateProductAttributeValuesStep = createStep(
  "update-product-attribute-values",
  async (upserts: ValueUpsert[], { container }) => {
    const toUpdate = upserts.filter((upsert): upsert is ValueUpsert & { id: string } => upsert.id !== null)
    if (!toUpdate.length) {
      return new StepResponse(0, [])
    }
    const service = productAttributeService(container)
    const current = await service.listProductAttributeValues({ id: toUpdate.map((upsert) => upsert.id) })
    await service.updateProductAttributeValues(toUpdate.map((upsert) => ({ id: upsert.id, ...fieldsOf(upsert) })))
    return new StepResponse(
      toUpdate.length,
      current.map((row) => ({ id: row.id, ...storedFromRow(row) }))
    )
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return
    }
    await productAttributeService(container).updateProductAttributeValues(previous)
  }
)
