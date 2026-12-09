import type { QuickOrderBlock } from "@/lib/cms/types"
import TableLayout from "@/modules/products/components/buy-box/table-layout"
import type { HttpTypes } from "@medusajs/types"
import Section from "../components/section"

/** Shown when the editor picked no variants. */
const DEFAULT_ROWS = 10

/**
 * One product with a variant table (Figma "Block 05 · Quick order"). The table is the product
 * page's buy box (`TableLayout`), starting on the editor's variants or the first 10.
 */
export default function QuickOrder({
  block,
  product,
  region,
}: {
  block: QuickOrderBlock
  product: HttpTypes.StoreProduct | null
  region: HttpTypes.StoreRegion | null
}) {
  if (!product?.variants?.length) return null

  return (
    <Section
      anchorId={block.anchorId}
      background={block.background}
      label={block.heading ?? product.title}
    >
      {block.heading && (
        <h2 className="heading-section mb-7">{block.heading}</h2>
      )}
      <TableLayout
        product={product}
        region={region}
        initialVariantIds={block.variantIds}
        defaultRows={DEFAULT_ROWS}
        titleAs={block.heading ? "h3" : "h2"}
      />
    </Section>
  )
}
