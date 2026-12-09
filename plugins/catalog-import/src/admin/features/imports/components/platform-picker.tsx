import { CheckCircleSolid } from "@medusajs/icons"
import { Badge, clx, Text } from "@medusajs/ui"
import { PLATFORM_GUIDES } from "../platforms"
import type { ImportPlatform } from "../types"
import { PlatformLogo } from "./platform-logo"

type PlatformPickerProps = {
  value: string | null
  available: ImportPlatform[]
  onChange: (id: string) => void
}

export const PlatformPicker = ({ value, available, onChange }: PlatformPickerProps) => (
  <div className="grid grid-cols-2 gap-3">
    {PLATFORM_GUIDES.map((guide) => {
      const enabled = available.includes(guide.platform)
      const selected = value === guide.id
      return (
        <button
          key={guide.id}
          type="button"
          disabled={!enabled}
          aria-pressed={selected}
          onClick={() => onChange(guide.id)}
          className={clx(
            "flex items-center gap-x-3 rounded-lg px-4 py-3 text-left transition-all",
            selected
              ? "bg-ui-bg-highlight shadow-borders-interactive-with-active"
              : "bg-ui-bg-component shadow-elevation-card-rest hover:shadow-elevation-card-hover",
            !enabled && "cursor-not-allowed opacity-50",
          )}
        >
          <PlatformLogo id={guide.id} />
          <Text size="small" weight="plus">
            {guide.label}
          </Text>
          {selected && <CheckCircleSolid className="text-ui-fg-interactive ml-auto" />}
          {!enabled && (
            <Badge size="2xsmall" color="grey" className="ml-auto">
              Soon
            </Badge>
          )}
        </button>
      )
    })}
  </div>
)
