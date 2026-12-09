import { clx, Text } from "@medusajs/ui"
import type { ReactNode } from "react"

export type CalloutProps = {
  title: string
  children: ReactNode
  /** "example" for a worked example, "info" for guidance. */
  variant?: "example" | "info"
  className?: string
}

/** A short boxed note inside a form: guidance, or a worked example of what the settings do. */
export const Callout = ({ title, children, variant = "info", className }: CalloutProps) => (
  <div
    className={clx(
      "flex flex-col gap-y-1 rounded-lg border px-4 py-3",
      variant === "example" ? "bg-ui-bg-subtle border-dashed" : "bg-ui-bg-component",
      className,
    )}
  >
    <Text size="small" weight="plus" className="text-ui-fg-subtle">
      {title}
    </Text>
    <Text size="small" className="text-ui-fg-base">
      {children}
    </Text>
  </div>
)
