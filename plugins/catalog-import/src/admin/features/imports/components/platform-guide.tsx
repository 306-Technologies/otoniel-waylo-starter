import { Text } from "@medusajs/ui"
import type { PlatformGuide } from "../platforms"

export const PlatformGuideSteps = ({ guide }: { guide: PlatformGuide }) => (
  <ol className="flex flex-col gap-y-3">
    {guide.steps.map((step, index) => (
      <li key={step} className="flex items-start gap-x-3">
        <span className="bg-ui-tag-neutral-bg flex size-5 shrink-0 items-center justify-center rounded-full">
          <Text size="xsmall" weight="plus">
            {index + 1}
          </Text>
        </span>
        <Text size="small" className="text-ui-fg-subtle">
          {step}
        </Text>
      </li>
    ))}
  </ol>
)
