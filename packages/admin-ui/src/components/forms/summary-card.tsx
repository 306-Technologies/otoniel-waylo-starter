import { Text } from "@medusajs/ui"
import { PreviewCard } from "./preview-card"

export type SummaryCardProps = {
  title?: string
  items: string[]
}

/** Reads a form back in plain sentences before it's saved. */
export const SummaryCard = ({ title = "Summary", items }: SummaryCardProps) => (
  <PreviewCard title={title}>
    <ul className="text-ui-fg-subtle flex flex-col gap-y-1">
      {items.map((item) => (
        <li key={item}>
          <Text size="small">• {item}</Text>
        </li>
      ))}
    </ul>
  </PreviewCard>
)
