import { EllipseMiniSolid } from "@medusajs/icons"
import { DatePicker, Text, clx } from "@medusajs/ui"
import { Popover as RadixPopover } from "radix-ui"
import { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { FilterChip } from "./filter-chip"
import { useTableFilterContext } from "./context"
import { useFilterParam } from "./use-filter-param"
import type { DateComparisonOperator, DateFilterDef } from "./types"

type DateFilterProps = {
  filter: DateFilterDef
  prefix?: string
  openOnMount: boolean
}

type Preset = {
  label: string
  value: DateComparisonOperator
}

const usePresets = (): Preset[] => {
  const { t } = useTranslation()

  return useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const day = 24 * 60 * 60 * 1000
    const daysAgo = (n: number) =>
      new Date(today.getTime() - n * day).toISOString()

    return [
      { label: t("filters.date.today", "Today"), value: { $gte: today.toISOString() } },
      { label: t("filters.date.lastSevenDays", "Last 7 days"), value: { $gte: daysAgo(7) } },
      { label: t("filters.date.lastThirtyDays", "Last 30 days"), value: { $gte: daysAgo(30) } },
      { label: t("filters.date.lastNinetyDays", "Last 90 days"), value: { $gte: daysAgo(90) } },
      { label: t("filters.date.lastTwelveMonths", "Last 12 months"), value: { $gte: daysAgo(365) } },
    ]
  }, [t])
}

const isSameComparison = (
  a: DateComparisonOperator,
  b: DateComparisonOperator
) => a.$gte === b.$gte && a.$lte === b.$lte && a.$gt === b.$gt && a.$lt === b.$lt

const parseComparison = (
  value: string | undefined
): DateComparisonOperator | undefined => {
  if (!value) {
    return undefined
  }
  try {
    const parsed = JSON.parse(value) as unknown
    if (typeof parsed === "object" && parsed !== null) {
      return parsed as DateComparisonOperator
    }
  } catch {
    return undefined
  }
  return undefined
}

const dateFromComparison = (
  comparison: DateComparisonOperator | undefined,
  key: "$gte" | "$lte"
): Date | undefined => {
  const raw = comparison?.[key]
  if (!raw) {
    return undefined
  }
  const date = new Date(raw)
  if (key === "$lte") {
    date.setHours(0, 0, 0, 0)
  }
  return date
}

export const DateFilter = ({ filter, prefix, openOnMount }: DateFilterProps) => {
  const { t } = useTranslation()
  const { key, label } = filter
  const { removeFilter } = useTableFilterContext()
  const { value, set, remove } = useFilterParam({ key, prefix })

  const [open, setOpen] = useState(openOnMount)
  const [showCustom, setShowCustom] = useState(false)

  const presets = usePresets()

  const comparison = parseComparison(value)
  const customStart = dateFromComparison(comparison, "$gte")
  const customEnd = dateFromComparison(comparison, "$lte")

  const presetLabel = comparison
    ? presets.find((p) => isSameComparison(p.value, comparison))?.label
    : undefined

  const formatDate = (date: Date | undefined) =>
    date
      ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date)
      : undefined

  const customLabel = [customStart, customEnd]
    .map(formatDate)
    .filter(Boolean)
    .join(" - ")

  const displayValue = presetLabel || customLabel || undefined

  const [previousValue, setPreviousValue] = useState<string | undefined>(
    displayValue
  )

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
    setPreviousValue(displayValue)

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    if (!next && !value) {
      timeoutRef.current = setTimeout(() => {
        removeFilter(key)
      }, 200)
    }
  }

  const handleSelectPreset = (preset: Preset) => {
    set(JSON.stringify(preset.value))
    setShowCustom(false)
  }

  const handleSelectCustom = () => {
    remove()
    setShowCustom((prev) => !prev)
  }

  const handleCustomChange = (date: Date | null, pos: "start" | "end") => {
    const opKey = pos === "start" ? "$gte" : "$lte"
    let dateValue = date

    if (opKey === "$lte" && date) {
      dateValue = new Date(date.getTime())
      dateValue.setHours(23, 59, 59, 999)
    }

    set(
      JSON.stringify({
        ...(comparison || {}),
        [opKey]: dateValue?.toISOString(),
      })
    )
  }

  return (
    <RadixPopover.Root modal open={open} onOpenChange={handleOpenChange}>
      <FilterChip
        label={label}
        value={displayValue}
        hadPreviousValue={!!previousValue}
        onRemove={handleRemove}
      />
      <RadixPopover.Portal>
        <RadixPopover.Content
          data-name="date_filter_content"
          align="start"
          sideOffset={8}
          collisionPadding={24}
          className="bg-ui-bg-base text-ui-fg-base shadow-elevation-flyout z-[1] h-full max-h-[var(--radix-popper-available-height)] w-[300px] overflow-auto rounded-lg outline-none"
          onInteractOutside={(e) => {
            if (
              e.target instanceof HTMLElement &&
              e.target.getAttribute("data-name") === "filters_menu_content"
            ) {
              e.preventDefault()
            }
          }}
        >
          <ul className="w-full p-1">
            {presets.map((preset) => {
              const isSelected =
                !!comparison && isSameComparison(preset.value, comparison)
              return (
                <li key={preset.label}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectPreset(preset)}
                    className="bg-ui-bg-base hover:bg-ui-bg-base-hover focus-visible:bg-ui-bg-base-pressed text-ui-fg-base txt-compact-small relative flex w-full cursor-pointer select-none items-center rounded-md px-2 py-1.5 outline-none transition-colors"
                  >
                    <div
                      className={clx(
                        "transition-fg flex h-5 w-5 items-center justify-center",
                        { "[&_svg]:invisible": !isSelected }
                      )}
                    >
                      <EllipseMiniSolid />
                    </div>
                    {preset.label}
                  </button>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                aria-pressed={showCustom}
                onClick={handleSelectCustom}
                className="bg-ui-bg-base hover:bg-ui-bg-base-hover focus-visible:bg-ui-bg-base-pressed text-ui-fg-base txt-compact-small relative flex w-full cursor-pointer select-none items-center rounded-md px-2 py-1.5 outline-none transition-colors"
              >
                <div
                  className={clx(
                    "transition-fg flex h-5 w-5 items-center justify-center",
                    { "[&_svg]:invisible": !showCustom }
                  )}
                >
                  <EllipseMiniSolid />
                </div>
                {t("filters.date.custom", "Custom")}
              </button>
            </li>
          </ul>
          {showCustom && (
            <div className="border-t px-1 pb-3 pt-1">
              <div>
                <div className="px-2 py-1">
                  <Text size="xsmall" leading="compact" weight="plus">
                    {t("filters.date.from", "From")}
                  </Text>
                </div>
                <div className="px-2 py-1">
                  <DatePicker
                    modal
                    maxValue={customEnd}
                    value={customStart}
                    onChange={(d) => handleCustomChange(d, "start")}
                  />
                </div>
              </div>
              <div>
                <div className="px-2 py-1">
                  <Text size="xsmall" leading="compact" weight="plus">
                    {t("filters.date.to", "To")}
                  </Text>
                </div>
                <div className="px-2 py-1">
                  <DatePicker
                    modal
                    minValue={customStart}
                    value={customEnd}
                    onChange={(d) => handleCustomChange(d, "end")}
                  />
                </div>
              </div>
            </div>
          )}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  )
}
