import { CheckMini, EllipseMiniSolid } from "@medusajs/icons"
import { clx } from "@medusajs/ui"
import { Popover as RadixPopover } from "radix-ui"
import { useEffect, useRef, useState } from "react"

import { FilterChip } from "./filter-chip"
import { useTableFilterContext } from "./context"
import { useFilterParam } from "./use-filter-param"
import type { SelectFilterDef } from "./types"

type SelectFilterProps = {
  filter: SelectFilterDef
  prefix?: string
  openOnMount: boolean
}

const parseValue = (value: string | undefined): string[] =>
  value ? value.split(",").filter(Boolean) : []

export const SelectFilter = ({
  filter,
  prefix,
  openOnMount,
}: SelectFilterProps) => {
  const { key, label, options, multiple } = filter
  const { removeFilter } = useTableFilterContext()
  const { value, set, remove } = useFilterParam({ key, prefix })

  const [open, setOpen] = useState(openOnMount)

  const selected = parseValue(value)

  const labelValues = selected
    .map((v) => options.find((o) => o.value === v)?.label)
    .filter((v): v is string => Boolean(v))

  const [previousValue, setPreviousValue] = useState<string[]>(labelValues)

  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const handleRemove = () => {
    remove()
    removeFilter(key)
  }

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    setPreviousValue(labelValues)

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    if (!next && selected.length === 0) {
      timeoutRef.current = setTimeout(() => {
        removeFilter(key)
      }, 200)
    }
  }

  const handleSelect = (optionValue: string) => {
    const isSelected = selected.includes(optionValue)

    if (!multiple) {
      if (isSelected) {
        remove()
      } else {
        set(optionValue)
      }
      return
    }

    const next = isSelected
      ? selected.filter((v) => v !== optionValue)
      : [...selected, optionValue]

    if (next.length === 0) {
      remove()
    } else {
      set(next.join(","))
    }
  }

  return (
    <RadixPopover.Root modal open={open} onOpenChange={handleOpenChange}>
      <FilterChip
        label={label}
        value={labelValues.join(", ")}
        hadPreviousValue={previousValue.length > 0}
        onRemove={handleRemove}
      />
      <RadixPopover.Portal>
        <RadixPopover.Content
          align="start"
          sideOffset={8}
          collisionPadding={8}
          className="bg-ui-bg-base text-ui-fg-base shadow-elevation-flyout z-[1] h-full max-h-[200px] w-[300px] overflow-auto rounded-lg p-1 outline-none"
          onInteractOutside={(e) => {
            if (
              e.target instanceof HTMLElement &&
              e.target.getAttribute("data-name") === "filters_menu_content"
            ) {
              e.preventDefault()
            }
          }}
        >
          {options.map((option) => {
            const isSelected = selected.includes(option.value)
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSelect(option.value)}
                className="bg-ui-bg-base hover:bg-ui-bg-base-hover focus-visible:bg-ui-bg-base-pressed text-ui-fg-base txt-compact-small relative flex w-full cursor-pointer select-none items-center gap-x-2 rounded-md px-2 py-1.5 outline-none transition-colors"
              >
                <div
                  className={clx(
                    "transition-fg flex h-5 w-5 items-center justify-center",
                    { "[&_svg]:invisible": !isSelected }
                  )}
                >
                  {multiple ? <CheckMini /> : <EllipseMiniSolid />}
                </div>
                {option.label}
              </button>
            )
          })}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  )
}
