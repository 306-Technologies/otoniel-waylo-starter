import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { createProductCategoriesWorkflow, deleteProductCategoriesWorkflow } from "@medusajs/medusa/core-flows"
import { z } from "@medusajs/framework/zod"
import { slugify } from "../../../import/values"

const Rows = z.array(z.object({ id: z.string(), handle: z.string(), name: z.string() }))
type Category = z.infer<typeof Rows>[number]

// Each level is matched under its parent, by handle or name (ADR 0022), so an existing Men > Shirts is reused.
// A new category takes its name as handle, or its whole path when another parent already has that handle.
export const ensureCatalogCategoriesStep = createStep(
  "ensure-catalog-categories",
  async (paths: string[][], { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const leaves: string[] = []
    const created: string[] = []
    try {
      for (const path of paths) {
        let parentId: string | null = null
        for (let depth = 1; depth <= path.length; depth += 1) {
          const name = path[depth - 1]
          const handle = slugify(name)
          if (!handle) {
            break
          }
          const { data }: { data: unknown[] } = await query.graph({
            entity: "product_category",
            fields: ["id", "handle", "name"],
            filters: { parent_category_id: parentId },
          })
          const found: Category | undefined = Rows.parse(data).find(
            (category) => category.handle === handle || category.name.toLowerCase() === name.toLowerCase(),
          )
          if (found) {
            parentId = found.id
            continue
          }
          const { data: taken } = await query.graph({ entity: "product_category", fields: ["id"], filters: { handle } })
          const { result } = await createProductCategoriesWorkflow(container).run({
            input: {
              product_categories: [
                {
                  name,
                  handle: taken.length ? slugify(path.slice(0, depth).join(" ")) : handle,
                  parent_category_id: parentId,
                  is_active: true,
                },
              ],
            },
          })
          parentId = result[0].id
          created.push(result[0].id)
        }
        if (parentId) {
          leaves.push(parentId)
        }
      }
    } catch (error) {
      // Medusa doesn't compensate the step that threw, so this step removes what it created itself.
      if (created.length) {
        await deleteProductCategoriesWorkflow(container).run({ input: [...created].reverse() })
      }
      throw error
    }
    return new StepResponse([...new Set(leaves)], created)
  },
  async (created, { container }) => {
    if (!created?.length) return
    await deleteProductCategoriesWorkflow(container).run({ input: [...created].reverse() })
  },
)
