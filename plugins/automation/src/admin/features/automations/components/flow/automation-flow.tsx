import { Text } from "@medusajs/ui"
import type { ReactNode } from "react"
import type { AutomationActionType } from "../../types"
import { AddActionMenu } from "./add-action-menu"
import { FlowConnector } from "./flow-connector"
import { FlowNode, type FlowNodeStatus } from "./flow-node"

// Dotted canvas behind the flow. The dots use the border token, which has its own
// light and dark value, so they stay faint in both themes.
export const FLOW_CANVAS =
  "bg-ui-bg-subtle bg-[radial-gradient(var(--border-strong)_1px,transparent_1px)] bg-[length:16px_16px]"

export type FlowNodeId = "trigger" | "conditions" | `action-${number}`

export type FlowAction = {
  key: string
  type: AutomationActionType
  title: string
  subtitle?: string
  status?: FlowNodeStatus
  invalid?: boolean
  menu?: ReactNode
}

// Trigger, then the IF node, then every action, read top to bottom like a
// flow. Pass `onSelect` to make the nodes editable.
export const AutomationFlow = ({
  trigger,
  conditions,
  actions,
  selected,
  invalid = [],
  onSelect,
  onAddAction,
  canAddAction = true,
}: {
  trigger: { title: string; subtitle?: string; muted?: boolean; status?: FlowNodeStatus }
  conditions: { title: string; subtitle?: string; status?: FlowNodeStatus }
  actions: FlowAction[]
  selected?: FlowNodeId
  invalid?: FlowNodeId[]
  onSelect?: (id: FlowNodeId) => void
  onAddAction?: (type: AutomationActionType) => void
  canAddAction?: boolean
}) => (
  <div className="flex w-full flex-col items-center">
    <FlowNode
      kind="trigger"
      step={1}
      title={trigger.title}
      subtitle={trigger.subtitle}
      muted={trigger.muted}
      status={trigger.status}
      selected={selected === "trigger"}
      invalid={invalid.includes("trigger")}
      onSelect={onSelect && (() => onSelect("trigger"))}
    />
    <FlowConnector />
    <FlowNode
      kind="condition"
      step={2}
      title={conditions.title}
      subtitle={conditions.subtitle}
      status={conditions.status}
      selected={selected === "conditions"}
      invalid={invalid.includes("conditions")}
      onSelect={onSelect && (() => onSelect("conditions"))}
    />
    {actions.map((action, index) => {
      const id: FlowNodeId = `action-${index}`
      return (
        <div key={action.key} className="flex w-full flex-col items-center">
          <FlowConnector />
          <FlowNode
            kind={action.type}
            step={index + 3}
            title={action.title}
            subtitle={action.subtitle}
            status={action.status}
            selected={selected === id}
            invalid={action.invalid || invalid.includes(id)}
            onSelect={onSelect && (() => onSelect(id))}
            menu={action.menu}
          />
        </div>
      )
    })}
    {onAddAction ? (
      <FlowConnector>
        <AddActionMenu onAdd={onAddAction} disabled={!canAddAction} />
      </FlowConnector>
    ) : (
      !actions.length && (
        <Text size="small" className="text-ui-fg-subtle py-4">
          No actions.
        </Text>
      )
    )}
  </div>
)
