import type { ReactNode } from "react"

type TableToolbarProps = {
  children?: ReactNode
  actions?: ReactNode
}

export const TableToolbar = ({ children, actions }: TableToolbarProps) => (
  <div className="flex items-center justify-between border-y px-6 py-4">
    <div className="flex flex-wrap items-center gap-2">{children}</div>
    {actions && (
      <div className="flex items-center gap-2">{actions}</div>
    )}
  </div>
)
