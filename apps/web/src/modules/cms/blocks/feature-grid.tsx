import type { FeatureGridBlock } from "@/lib/cms/types"
import Section from "../components/section"

export default function FeatureGrid({ block }: { block: FeatureGridBlock }) {
  return (
    <Section anchorId={block.anchorId} background={block.background}>
      {block.heading && (
        <h2 className="heading-section mb-8">{block.heading}</h2>
      )}
      <ul className="grid gap-8 xsmall:grid-cols-2 small:grid-cols-3">
        {block.items.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-2 border-t border-current pt-4"
          >
            <h3 className="heading-card">{item.title}</h3>
            {item.body && (
              <p className="whitespace-pre-line opacity-80">{item.body}</p>
            )}
          </li>
        ))}
      </ul>
    </Section>
  )
}
