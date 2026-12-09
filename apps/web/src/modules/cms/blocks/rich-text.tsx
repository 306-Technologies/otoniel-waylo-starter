import type { RichTextBlock } from "@/lib/cms/types"
import RichText from "../components/rich-text"
import Section from "../components/section"

export default function RichTextSection({ block }: { block: RichTextBlock }) {
  return (
    <Section anchorId={block.anchorId} background={block.background}>
      <RichText
        nodes={block.content}
        className={block.width === "narrow" ? "max-w-prose" : "max-w-5xl"}
      />
    </Section>
  )
}
