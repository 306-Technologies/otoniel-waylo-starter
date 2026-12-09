import type { MediaTextBlock } from "@/lib/cms/types"
import { CmsLinks } from "../components/cms-link"
import CmsImage from "../components/cms-image"
import RichText from "../components/rich-text"
import Section from "../components/section"

export default function MediaText({ block }: { block: MediaTextBlock }) {
  return (
    <Section anchorId={block.anchorId} background={block.background}>
      <div className="grid items-center gap-10 small:grid-cols-2">
        <CmsImage
          image={block.image}
          sizes="(min-width: 1024px) 50vw, 100vw"
          className={`h-auto w-full rounded object-cover ${
            block.imagePosition === "right" ? "small:order-last" : ""
          }`}
        />
        <div className="flex flex-col items-start gap-6">
          <h2 className="heading-section">{block.heading}</h2>
          <RichText nodes={block.body} />
          <CmsLinks links={block.links} />
        </div>
      </div>
    </Section>
  )
}
