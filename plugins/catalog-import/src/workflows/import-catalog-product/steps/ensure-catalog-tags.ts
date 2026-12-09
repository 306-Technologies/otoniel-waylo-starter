import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { createProductTagsWorkflow, deleteProductTagsWorkflow } from "@medusajs/medusa/core-flows"
import { z } from "@medusajs/framework/zod"

const Rows = z.array(z.object({ id: z.string(), value: z.string() }))

export const ensureCatalogTagsStep = createStep(
  "ensure-catalog-tags",
  async (values: string[], { container }) => {
    const wanted = [...new Set(values)]
    if (!wanted.length) {
      return new StepResponse<string[], string[]>([], [])
    }
    const { data } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph({ entity: "product_tag", fields: ["id", "value"], filters: { value: wanted } })
    const existing = Rows.parse(data)
    const missing = wanted.filter((value) => !existing.some((tag) => tag.value === value))
    const { result } = missing.length
      ? await createProductTagsWorkflow(container).run({ input: { product_tags: missing.map((value) => ({ value })) } })
      : { result: [] }
    const created = result.map(({ id }) => id)
    return new StepResponse([...existing.map(({ id }) => id), ...created], created)
  },
  async (created, { container }) => {
    if (!created?.length) return
    await deleteProductTagsWorkflow(container).run({ input: { ids: created } })
  },
)
