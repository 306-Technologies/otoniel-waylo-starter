import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { createProductsWorkflow, deleteProductsWorkflow } from "@medusajs/medusa/core-flows"
import type { CopiedImages } from "./copy-catalog-images"
import { IMPORTED_IMAGES } from "./copy-catalog-images"
import type { LoadedRow } from "./load-import-row"
import { keyOf, optionsOf, type Saved, variantFields, variantOptions } from "./product-shapes"

export const createCatalogProductStep = createStep(
  "create-catalog-product",
  async (input: { row: LoadedRow; category_ids: string[]; tag_ids: string[]; images: CopiedImages }, { container }) => {
    const { product, currency_code, sales_channel_id } = input.row
    const { result } = await createProductsWorkflow(container).run({
      input: {
        products: [
          {
            title: product.title,
            handle: product.handle,
            description: product.description ?? undefined,
            status: product.status,
            options: optionsOf(product),
            variants: product.variants.map((variant) => ({
              ...variantFields(variant),
              sku: variant.sku ?? undefined,
              options: variantOptions(product, variant),
              prices: [{ currency_code, amount: variant.price }],
            })),
            images: input.images.urls.map((url) => ({ url })),
            thumbnail: input.images.urls[0],
            category_ids: input.category_ids,
            tag_ids: input.tag_ids,
            sales_channels: [{ id: sales_channel_id }],
            metadata: { [IMPORTED_IMAGES]: input.images.imported },
          },
        ],
      },
    })
    const created = result[0]
    const variants = created.variants ?? []
    const saved: Saved = {
      product_id: created.id,
      outcome: "created",
      variant_ids: product.variants.flatMap((variant) => {
        const match = variants.find((candidate) =>
          variant.sku ? candidate.sku === variant.sku : candidate.title === variant.title,
        )
        return match ? [{ key: keyOf(product, variant), id: match.id }] : []
      }),
    }
    return new StepResponse(saved, created.id)
  },
  async (createdId, { container }) => {
    if (!createdId) return
    await deleteProductsWorkflow(container).run({ input: { ids: [createdId] } })
  },
)

