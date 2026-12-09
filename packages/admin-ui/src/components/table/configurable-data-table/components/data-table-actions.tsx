import { ArrowPath, Spinner } from "@medusajs/icons"
import { Button } from "@medusajs/ui"
import { Link } from "react-router-dom"

import { TABLE_LABELS } from "../constants"
import type { TableAction } from "../types"

export const DataTableAction = ({ label, icon, disabled, ...props }: TableAction) => {
  const content = (
    <>
      {icon}
      {label}
    </>
  )

  if ("to" in props) {
    return (
      <Button
        size="small"
        variant="secondary"
        className="whitespace-nowrap"
        disabled={disabled}
        asChild
      >
        <Link to={props.to}>{content}</Link>
      </Button>
    )
  }

  return (
    <Button
      size="small"
      variant="secondary"
      type="button"
      className="whitespace-nowrap"
      disabled={disabled}
      onClick={props.onClick}
    >
      {content}
    </Button>
  )
}

export const DataTableActions = ({ actions }: { actions: TableAction[] }) => (
  <div className="flex items-center gap-x-2">
    {actions.map((action) => (
      <DataTableAction key={action.label} {...action} />
    ))}
  </div>
)

type DataTableRefreshProps = {
  onRefresh: () => void
  isRefreshing: boolean
}

export const DataTableRefresh = ({
  onRefresh,
  isRefreshing,
}: DataTableRefreshProps) => (
  <Button
    size="small"
    variant="secondary"
    type="button"
    className="whitespace-nowrap"
    disabled={isRefreshing}
    onClick={onRefresh}
  >
    {isRefreshing ? (
      <Spinner className="animate-spin" />
    ) : (
      <ArrowPath className="text-ui-fg-subtle" />
    )}
    {TABLE_LABELS.refresh}
  </Button>
)
