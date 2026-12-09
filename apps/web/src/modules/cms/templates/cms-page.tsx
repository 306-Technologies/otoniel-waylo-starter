import type { CmsBlock, CmsPage as Page } from "@/lib/cms/types"
import type { CommerceData } from "@/lib/data/server/cms-commerce"
import type { HttpTypes } from "@medusajs/types"
import { Fragment } from "react"
import CategoryGrid from "../blocks/category-grid"
import CtaBand from "../blocks/cta-band"
import Faq from "../blocks/faq"
import FeatureGrid from "../blocks/feature-grid"
import Hero from "../blocks/hero"
import HeroSlider from "../blocks/hero-slider"
import MediaText from "../blocks/media-text"
import ProductRail from "../blocks/product-rail"
import QuickOrder from "../blocks/quick-order"
import RichTextSection from "../blocks/rich-text"
import SignUp from "../blocks/sign-up"

type Props = {
  commerce: CommerceData
  region: HttpTypes.StoreRegion | null
  first: boolean
}

const own = <T,>(record: Record<string, T[]>, key: string): T[] =>
  Object.hasOwn(record, key) ? record[key] : []

// The one registry from blockType to component (ADR 0017).
function renderBlock(block: CmsBlock, { commerce, region, first }: Props) {
  switch (block.type) {
    case "hero":
      return <Hero block={block} first={first} />
    case "heroSlider":
      return <HeroSlider block={block} first={first} />
    case "quickOrder":
      return (
        <QuickOrder
          block={block}
          product={
            Object.hasOwn(commerce.quickOrders, block.id)
              ? commerce.quickOrders[block.id]
              : null
          }
          region={region}
        />
      )
    case "productRail":
      return (
        <ProductRail
          block={block}
          products={own(commerce.products, block.id)}
          region={region}
        />
      )
    case "categoryGrid":
      return (
        <CategoryGrid
          block={block}
          categories={own(commerce.categories, block.id)}
          total={commerce.categoryTotal}
        />
      )
    case "richText":
      return <RichTextSection block={block} />
    case "mediaText":
      return <MediaText block={block} />
    case "ctaBand":
      return <CtaBand block={block} />
    case "featureGrid":
      return <FeatureGrid block={block} />
    case "faq":
      return <Faq block={block} />
    case "signUp":
      return <SignUp block={block} />
    case "unknown":
      // A block added in the CMS after this storefront was built.
      return import.meta.env.DEV ? (
        <div className="content-container py-6">
          <p className="rounded border border-dashed border-border p-4 font-mono text-xs text-muted-foreground">
            Unknown block type &quot;{block.blockType}&quot;. It renders nothing
            in production.
          </p>
        </div>
      ) : null
  }
}

export default function CmsPage({
  page,
  commerce,
  region,
}: {
  page: Page
  commerce: CommerceData
  region: HttpTypes.StoreRegion | null
}) {
  const firstHero = page.blocks.find(
    (block) => block.type === "hero" || block.type === "heroSlider"
  )
  return (
    <div className="flex flex-col">
      {/* Without a hero the page title is the h1. */}
      {!firstHero && <h1 className="sr-only">{page.title}</h1>}
      {page.blocks.map((block) => (
        <Fragment key={block.id}>
          {renderBlock(block, { commerce, region, first: block === firstHero })}
        </Fragment>
      ))}
    </div>
  )
}
