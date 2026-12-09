import type { HeroBlock } from "@/lib/cms/types"
import HeroPanel from "../components/hero-panel"
import Section from "../components/section"

/** The single-banner hero. The slider variant is `hero-slider.tsx`. */
export default function Hero({
  block,
  first,
}: {
  block: HeroBlock
  first: boolean
}) {
  return (
    <Section anchorId={block.anchorId} background={block.background}>
      <HeroPanel
        // The first hero on a page is its h1.
        headingLevel={first ? "h1" : "h2"}
        eyebrow={block.eyebrow}
        heading={block.heading}
        body={block.body}
        links={block.links}
        image={block.image}
        priority={first}
        sizes="(min-width: 1024px) 80vw, 100vw"
      />
    </Section>
  )
}
