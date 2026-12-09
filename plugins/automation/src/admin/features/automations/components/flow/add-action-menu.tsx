import { ChatBubbleLeftRight, Envelope, GlobeEurope, Plus } from "@medusajs/icons"
import { DropdownMenu, IconButton } from "@medusajs/ui"
import { ACTION_LABELS } from "../../labels"
import type { AutomationActionType } from "../../types"

const ITEMS: { type: AutomationActionType; icon: React.ReactNode }[] = [
  { type: "webhook", icon: <GlobeEurope /> },
  { type: "email", icon: <Envelope /> },
  { type: "slack", icon: <ChatBubbleLeftRight /> },
]

export const AddActionMenu = ({ onAdd, disabled }: { onAdd: (type: AutomationActionType) => void; disabled?: boolean }) => (
  <DropdownMenu>
    <DropdownMenu.Trigger asChild>
      <IconButton size="small" type="button" disabled={disabled} aria-label="Add action">
        <Plus />
      </IconButton>
    </DropdownMenu.Trigger>
    <DropdownMenu.Content>
      {ITEMS.map(({ type, icon }) => (
        <DropdownMenu.Item key={type} className="gap-x-2" onClick={() => onAdd(type)}>
          {icon}
          {ACTION_LABELS[type]}
        </DropdownMenu.Item>
      ))}
    </DropdownMenu.Content>
  </DropdownMenu>
)
