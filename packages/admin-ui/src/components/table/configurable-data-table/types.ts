import type { HttpTypes } from "@medusajs/types"
import type { ReactNode } from "react"

export type ViewConfiguration = HttpTypes.AdminViewConfiguration

export type ActiveViewConfigurationResponse =
  HttpTypes.AdminViewConfigurationResponse & {
    active_view_configuration_id?: string | null
    is_default_active?: boolean
    default_type?: "system" | "code"
  }

export type ColumnVisibility = Record<string, boolean>

export type SortingState = { id: string; desc: boolean }

/** Filter values are stored JSON-encoded in the URL and in saved views. */
export type FilterValues = Record<string, unknown>

/** Table state that a saved view captures, read from the URL. */
export type TableConfiguration = {
  filters: FilterValues
  sorting: SortingState | null
  search: string
}

export type CurrentColumns = {
  visible: string[]
  order: string[]
}

/**
 * Params handed to `TableAdapter.useData`. Filter values arrive parsed from
 * the URL: select filters are string arrays, date filters operator objects.
 */
export type ConfigurableTableQuery = {
  fields: string
  limit: number
  offset: number
  q?: string
  order?: string
  [filterId: string]: unknown
}

export type ConfigurableTableData<TData> = {
  data: TData[] | undefined
  count: number | undefined
  isLoading: boolean
  isError: boolean
  error: Error | null
  /** Surfaces a Refresh entry in the table's action menu when provided. */
  refetch?: () => unknown
  /** Shown above the rows, e.g. a warning that results are incomplete. */
  notice?: ReactNode
}

export type TableAction = {
  label: string
  icon?: ReactNode
  disabled?: boolean
} & ({ to: string } | { onClick: () => void })

export type TableActionMenuAction = {
  label: string
  icon: ReactNode
  disabled?: boolean
} & ({ to: string } | { onClick: () => void })

export type TableActionMenu = {
  groups: { actions: TableActionMenuAction[] }[]
}
