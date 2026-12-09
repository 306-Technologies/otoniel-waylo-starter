import { Button, clx } from "@medusajs/ui"
import { Popover as RadixPopover } from "radix-ui"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useTranslation } from "react-i18next"

import { TableFilterContext } from "./context"
import { DateFilter } from "./date-filter"
import { SelectFilter } from "./select-filter"
import type { ActiveFilter, FilterDef, TableFilterProps } from "./types"

const resolveKey = (key: string, prefix?: string) =>
  prefix ? `${prefix}_${key}` : key

const getInitialFilters = (
  searchParams: URLSearchParams,
  filters: FilterDef[],
  prefix?: string
): ActiveFilter[] =>
  filters
    .filter((filter) => searchParams.get(resolveKey(filter.key, prefix)))
    .map((filter) => ({ ...filter, openOnMount: false }))

export const TableFilter = ({ filters, prefix }: TableFilterProps) => {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [open, setOpen] = useState(false)

  const [activeFilters, setActiveFilters] = useState<ActiveFilter[]>(() =>
    getInitialFilters(searchParams, filters, prefix)
  )

  const initialMount = useRef(true)

  useEffect(() => {
    if (initialMount.current) {
      filters.forEach((filter) => {
        const value = searchParams.get(resolveKey(filter.key, prefix))
        setActiveFilters((prev) =>
          value && !prev.find((af) => af.key === filter.key)
            ? [...prev, { ...filter, openOnMount: false }]
            : prev
        )
      })
      initialMount.current = false
    }
  }, [filters, prefix, searchParams])

  const availableFilters = filters.filter(
    (f) => !activeFilters.find((af) => af.key === f.key)
  )

  const addFilter = (filter: FilterDef) => {
    setOpen(false)
    setActiveFilters((prev) => [...prev, { ...filter, openOnMount: true }])
  }

  const removeFilter = useCallback((key: string) => {
    setActiveFilters((prev) => prev.filter((f) => f.key !== key))
  }, [])

  const removeAllFilters = useCallback(() => {
    setActiveFilters([])
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev)
      filters.forEach((filter) => params.delete(resolveKey(filter.key, prefix)))
      params.delete(resolveKey("offset", prefix))
      return params
    })
  }, [filters, prefix, setSearchParams])

  const contextValue = useMemo(
    () => ({ removeFilter, removeAllFilters }),
    [removeFilter, removeAllFilters]
  )

  return (
    <TableFilterContext.Provider value={contextValue}>
      <div className="flex flex-wrap items-center gap-2">
        {activeFilters.map((filter) => {
          switch (filter.type) {
            case "select":
              return (
                <SelectFilter
                  key={filter.key}
                  filter={filter}
                  prefix={prefix}
                  openOnMount={filter.openOnMount}
                />
              )
            case "date":
              return (
                <DateFilter
                  key={filter.key}
                  filter={filter}
                  prefix={prefix}
                  openOnMount={filter.openOnMount}
                />
              )
            default:
              return null
          }
        })}

        {availableFilters.length > 0 && (
          <RadixPopover.Root modal open={open} onOpenChange={setOpen}>
            <RadixPopover.Trigger asChild>
              <Button size="small" variant="secondary">
                {t("filters.addFilter", "Add filter")}
              </Button>
            </RadixPopover.Trigger>
            <RadixPopover.Portal>
              <RadixPopover.Content
                data-name="filters_menu_content"
                align="start"
                sideOffset={8}
                collisionPadding={8}
                className="bg-ui-bg-base text-ui-fg-base shadow-elevation-flyout z-[1] h-full max-h-[200px] w-[300px] overflow-auto rounded-lg p-1 outline-none"
                onCloseAutoFocus={(e) => {
                  if (activeFilters.find((f) => f.openOnMount)) {
                    e.preventDefault()
                  }
                }}
              >
                {availableFilters.map((filter) => (
                  <button
                    key={filter.key}
                    type="button"
                    onClick={() => addFilter(filter)}
                    className="bg-ui-bg-base hover:bg-ui-bg-base-hover focus-visible:bg-ui-bg-base-pressed text-ui-fg-base txt-compact-small relative flex w-full cursor-pointer select-none items-center rounded-md px-2 py-1.5 text-left outline-none transition-colors"
                  >
                    {filter.label}
                  </button>
                ))}
              </RadixPopover.Content>
            </RadixPopover.Portal>
          </RadixPopover.Root>
        )}

        {activeFilters.length > 0 && (
          <button
            type="button"
            onClick={removeAllFilters}
            className={clx(
              "text-ui-fg-muted transition-fg txt-compact-small-plus rounded-md px-2 py-1",
              "hover:text-ui-fg-subtle",
              "focus-visible:shadow-borders-focus"
            )}
          >
            {t("filters.clearAll", "Clear all")}
          </button>
        )}
      </div>
    </TableFilterContext.Provider>
  )
}
