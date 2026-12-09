import { BoltSolid, ChatBubbleLeftRight, ChevronRightMini, Envelope, Funnel, GlobeEurope } from "@medusajs/icons"
import { Badge, clx, Text } from "@medusajs/ui"
import type { ReactNode } from "react"

export type FlowNodeKind = "trigger" | "condition" | "webhook" | "email" | "slack"

// Where a step stands while it's being edited. `invalid` (from a failed save)
// wins over this.
export type FlowNodeStatus = "ready" | "incomplete"

// Tag tokens have separate light and dark values, so the tile and the kind
// label keep their contrast in both themes. `fg-muted` does not (same grey in
// both), which is why it isn't used on the card.
const KINDS: Record<FlowNodeKind, { label: string; icon: ReactNode; tile: string; text: string }> = {
  trigger: {
    label: "Trigger",
    icon: <BoltSolid />,
    tile: "bg-ui-tag-orange-bg border-ui-tag-orange-border text-ui-tag-orange-icon",
    text: "text-ui-tag-orange-text",
  },
  condition: {
    label: "If",
    icon: <Funnel />,
    tile: "bg-ui-tag-purple-bg border-ui-tag-purple-border text-ui-tag-purple-icon",
    text: "text-ui-tag-purple-text",
  },
  webhook: {
    label: "Webhook",
    icon: <GlobeEurope />,
    tile: "bg-ui-tag-blue-bg border-ui-tag-blue-border text-ui-tag-blue-icon",
    text: "text-ui-tag-blue-text",
  },
  email: {
    label: "Email",
    icon: <Envelope />,
    tile: "bg-ui-tag-green-bg border-ui-tag-green-border text-ui-tag-green-icon",
    text: "text-ui-tag-green-text",
  },
  slack: {
    label: "Slack",
    icon: <ChatBubbleLeftRight />,
    tile: "bg-ui-tag-neutral-bg border-ui-tag-neutral-border text-ui-tag-neutral-icon",
    text: "text-ui-fg-subtle",
  },
}

const StatusBadge = ({ status, invalid }: { status?: FlowNodeStatus; invalid: boolean }) => {
  if (invalid) {
    return (
      <Badge size="2xsmall" color="red">
        Needs fixing
      </Badge>
    )
  }
  if (status === "incomplete") {
    return (
      <Badge size="2xsmall" color="orange">
        Needs setup
      </Badge>
    )
  }
  if (status === "ready") {
    return (
      <Badge size="2xsmall" color="green">
        Ready
      </Badge>
    )
  }
  return null
}

// A step in the flow: a header strip (kind, then status or menu) over
// the step's summary. With `onSelect` the whole card is a button.
export const FlowNode = ({
  kind,
  step,
  title,
  subtitle,
  status,
  selected = false,
  invalid = false,
  muted = false,
  onSelect,
  menu,
}: {
  kind: FlowNodeKind
  step: number
  title: string
  subtitle?: string
  status?: FlowNodeStatus
  selected?: boolean
  invalid?: boolean
  muted?: boolean
  onSelect?: () => void
  menu?: ReactNode
}) => {
  const { label, icon, tile, text } = KINDS[kind]
  const header = (
    <div className="border-ui-border-base flex min-h-10 w-full items-center gap-x-2 border-b px-3 py-2">
      <div className={clx("flex size-6 shrink-0 items-center justify-center rounded-md border", tile)}>{icon}</div>
      <Text size="xsmall" weight="plus" className={clx("uppercase tracking-wide", text)}>
        <span className="sr-only">Step {step}: </span>
        {label}
      </Text>
      <div className="ml-auto flex items-center">
        {menu ?? <StatusBadge status={status} invalid={invalid} />}
      </div>
    </div>
  )
  const body = (
    <div className="flex w-full items-center gap-x-3 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-col gap-y-0.5">
        <Text
          size="small"
          weight="plus"
          className={clx("truncate", muted ? "text-ui-fg-subtle italic" : "text-ui-fg-base")}
        >
          {title}
        </Text>
        {subtitle && (
          <Text size="small" className="text-ui-fg-subtle truncate">
            {subtitle}
          </Text>
        )}
      </div>
      {onSelect && <ChevronRightMini className="text-ui-fg-subtle shrink-0" />}
    </div>
  )
  const frame = clx(
    "bg-ui-bg-base flex w-full flex-col overflow-hidden rounded-lg text-left",
    selected
      ? "shadow-borders-interactive-with-active"
      : invalid
        ? "shadow-borders-error"
        : "shadow-elevation-card-rest",
    onSelect && "cursor-pointer transition-shadow",
    onSelect && !selected && !invalid && "hover:shadow-elevation-card-hover"
  )

  // The step number sits in the gutter left of the card, level with the header,
  // so the card itself stays centred on the connector line. The offset is inline because the
  // dashboard's CSS has no `right-full` or `mr-3`, and plugin-only classes are dropped.
  return (
    <div className="relative w-full max-w-[440px]">
      <div
        aria-hidden
        style={{ right: "100%", marginRight: 12 }}
        className="bg-ui-bg-base text-ui-fg-subtle txt-compact-xsmall-plus shadow-borders-base absolute top-2 hidden size-6 items-center justify-center rounded-full tabular-nums md:flex"
      >
        {step}
      </div>
      {onSelect ? (
        <button type="button" className={frame} onClick={onSelect} aria-pressed={selected}>
          {header}
          {body}
        </button>
      ) : (
        <div className={frame}>
          {header}
          {body}
        </div>
      )}
    </div>
  )
}
