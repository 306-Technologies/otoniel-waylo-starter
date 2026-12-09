import { CheckCircleSolid } from "@medusajs/icons"
import { Text, clx } from "@medusajs/ui"
import type { ReactNode } from "react"

type ViewItemProps = {
  name: string
  isActive: boolean
  onSelect: () => void
  actions?: ReactNode
}

export const ViewItem = ({ name, isActive, onSelect, actions }: ViewItemProps) => (
  <div
    role="button"
    tabIndex={0}
    onClick={onSelect}
    onKeyDown={(event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault()
        onSelect()
      }
    }}
    className={clx(
      "bg-ui-bg-base group flex cursor-pointer items-center justify-between rounded-lg border p-3 transition-colors",
      isActive
        ? "border-ui-border-interactive"
        : "border-ui-border-base hover:bg-ui-bg-base-hover"
    )}
  >
    <div className="flex items-center gap-x-3">
      {isActive && <CheckCircleSolid className="text-ui-fg-interactive" />}
      <Text weight={isActive ? "plus" : "regular"}>{name}</Text>
    </div>
    {actions && (
      <div
        className="flex items-center opacity-0 transition-opacity group-hover:opacity-100"
        onClick={(event) => event.stopPropagation()}
      >
        {actions}
      </div>
    )}
  </div>
)
