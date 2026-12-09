import type { ProductRailBlock } from "@/lib/cms/types"
import ProductPreview from "@/modules/products/components/product-preview"
import type { HttpTypes } from "@medusajs/types"
import { CmsLinks } from "../components/cms-link"
import Section from "../components/section"

/**
 * Heading, optional "View all" link and product cards in a grid that wraps: one column on
 * phones, two from `xsmall`, four from `small` and five from `large`. The editor's badge
 * goes on every card.
 */
export default function ProductRail({
  block,
  products,
  region,
}: {
  block: ProductRailBlock
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion | null
}) {
  // Handles that no longer exist are skipped; a rail with nothing left renders nothing.
  if (!products.length || !region) return null
  return (
    <Section
      anchorId={block.anchorId}
      background={block.background}
      label={block.heading}
    >
      <div className="mb-8 flex items-end justify-between gap-4">
        <h2 className="heading-section">{block.heading}</h2>
        {block.viewAll && <CmsLinks links={[block.viewAll]} />}
      </div>
      <ul className="grid grid-cols-1 gap-4 xsmall:grid-cols-2 small:grid-cols-4 small:gap-6 large:grid-cols-5">
        {products.map((product, index) => (
          <li key={product.id}>
            <ProductPreview
              product={product}
              region={region}
              badge={block.badge}
              isFeatured={index < 5}
            />
          </li>
        ))}
      </ul>
    </Section>
  )
}
