import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { addCatalogPricesStep } from "./steps/add-catalog-prices"
import { copyCatalogImagesStep } from "./steps/copy-catalog-images"
import { createCatalogProductStep } from "./steps/create-catalog-product"
import { createCatalogVariantsStep } from "./steps/create-catalog-variants"
import { ensureCatalogCategoriesStep } from "./steps/ensure-catalog-categories"
import { ensureCatalogTagsStep } from "./steps/ensure-catalog-tags"
import { linkCatalogSalesChannelStep } from "./steps/link-catalog-sales-channel"
import { loadImportRowStep } from "./steps/load-import-row"
import { planCatalogUpdateStep } from "./steps/plan-catalog-update"
import { keyOf, type Saved } from "./steps/product-shapes"
import { removeReplacedCatalogPricesStep } from "./steps/remove-replaced-catalog-prices"
import { setCatalogStockStep } from "./steps/set-catalog-stock"
import { updateCatalogProductStep } from "./steps/update-catalog-product"
import { updateCatalogVariantsStep } from "./steps/update-catalog-variants"

// Imports one product of a running import: categories, tags and images, then the product (created, or updated in
// steps that each undo themselves), its price in the import's currency and its stock (ADR 0022). The runner records
// the outcome; a failure undoes this product's writes and fails only this product.
export const importCatalogProductWorkflow = createWorkflow(
  "import-catalog-product",
  function (input: { import_id: string; row_id: string }) {
    const row = loadImportRowStep(input)
    const categoryIds = ensureCatalogCategoriesStep(transform({ row }, (data) => data.row.product.categories))
    const tagIds = ensureCatalogTagsStep(transform({ row }, (data) => data.row.product.tags))
    const images = copyCatalogImagesStep(
      transform({ row }, (data) => ({
        product_id: data.row.product_id,
        handle: data.row.product.handle,
        sources: data.row.product.images,
      })),
    )
    const writes = transform({ row, categoryIds, tagIds, images }, (data) => ({
      row: data.row,
      category_ids: data.categoryIds,
      tag_ids: data.tagIds,
      images: data.images,
    }))

    const created = when("create-new-catalog-product", { row }, (data) => !data.row.product_id).then(() =>
      createCatalogProductStep(writes),
    )

    const updated = when("update-existing-catalog-product", { row }, (data) => Boolean(data.row.product_id)).then(() => {
      const plan = planCatalogUpdateStep(writes)
      updateCatalogProductStep(transform({ plan }, (data) => ({ product: data.plan.product, previous: data.plan.previous_product })))
      updateCatalogVariantsStep(
        transform({ plan }, (data) => ({ updates: data.plan.variant_updates, previous: data.plan.previous_variants })),
      )
      const newVariants = createCatalogVariantsStep(
        transform({ plan, row }, (data) => ({
          product_id: data.plan.product_id,
          currency_code: data.row.currency_code,
          variants: data.plan.new_variants,
        })),
      )
      linkCatalogSalesChannelStep(
        transform({ plan }, (data) => ({ product_id: data.plan.product_id, sales_channel_id: data.plan.link_sales_channel })),
      )
      return transform(
        { plan, newVariants },
        (data): Saved => ({
          product_id: data.plan.product_id,
          outcome: "updated",
          variant_ids: [...data.plan.variant_ids, ...data.newVariants],
        }),
      )
    })

    // Exactly one branch runs, so `saved` is always set; the steps below read it defensively all the same.
    const saved = transform({ created, updated }, (data): Saved | undefined => data.created ?? data.updated)
    const idOf = (value: Saved | undefined, key: string) => value?.variant_ids.find((entry) => entry.key === key)?.id

    const replaced = addCatalogPricesStep(
      transform({ row, saved }, (data) => ({
        currency_code: data.row.currency_code,
        prices:
          data.saved?.outcome === "updated"
            ? data.row.product.variants.flatMap((variant) => {
                const id = idOf(data.saved, keyOf(data.row.product, variant))
                return id ? [{ variant_id: id, amount: variant.price }] : []
              })
            : [],
      })),
    )
    removeReplacedCatalogPricesStep(transform({ row, replaced }, (data) => ({ currency_code: data.row.currency_code, replaced: data.replaced })))

    const stockWarnings = setCatalogStockStep(
      transform({ row, saved }, (data) => ({
        location_id: data.row.stock_location_id,
        stock: data.row.product.variants.flatMap((variant) => {
          const id = idOf(data.saved, keyOf(data.row.product, variant))
          return id && variant.manage_inventory && variant.stock !== null ? [{ variant_id: id, quantity: variant.stock }] : []
        }),
      })),
    )
    return new WorkflowResponse(
      transform({ saved, images, stockWarnings }, (data) => ({
        product_id: data.saved?.product_id ?? null,
        outcome: data.saved?.outcome ?? "updated",
        warnings: [...data.images.warnings, ...data.stockWarnings],
      })),
    )
  },
)
