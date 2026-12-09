import { createContext, useContext } from "react"

type TableFilterContextValue = {
  removeFilter: (key: string) => void
  removeAllFilters: () => void
}

export const TableFilterContext =
  createContext<TableFilterContextValue | null>(null)

export const useTableFilterContext = () => {
  const ctx = useContext(TableFilterContext)
  if (!ctx) {
    throw new Error(
      "useTableFilterContext must be used within a TableFilter"
    )
  }
  return ctx
}
