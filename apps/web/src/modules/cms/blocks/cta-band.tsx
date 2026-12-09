import type { CtaBandBlock } from "@/lib/cms/types"
import { CmsLinks } from "../components/cms-link"
import Section from "../components/section"

export default function CtaBand({ block }: { block: CtaBandBlock }) {
  return (
    <Section anchorId={block.anchorId} background={block.background}>
      <div className="flex flex-col items-start justify-between gap-6 small:flex-row small:items-center">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="heading-section">{block.heading}</h2>
          {block.body && (
            <p className="whitespace-pre-line opacity-80">{block.body}</p>
          )}
        </div>
        <CmsLinks links={block.links} />
      </div>
    </Section>
  )
}
