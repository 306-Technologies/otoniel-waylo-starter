import { createDataTableFilterHelper, type DataTableFilter } from "@medusajs/ui"

const DAY_MS = 24 * 60 * 60 * 1000

const PRESETS = [
  { label: "Today", days: 0 },
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "Last 12 months", days: 365 },
] as const

const startOfDayDaysAgo = (days: number) => {
  const date = new Date(Date.now() - days * DAY_MS)
  date.setHours(0, 0, 0, 0)
  return date.toISOString()
}

type DateFilterField = { id: string; label: string }

const DEFAULT_DATE_FIELDS: DateFilterField[] = [
  { id: "created_at", label: "Created" },
  { id: "updated_at", label: "Updated" },
]

/**
 * Date filters with relative presets and a custom range. Values are
 * `{ $gte, $lte }` operator objects, which Medusa list routes accept.
 */
export const createDateFilters = (
  fields: DateFilterField[] = DEFAULT_DATE_FIELDS
): DataTableFilter[] => {
  const filterHelper = createDataTableFilterHelper<Record<string, string>>()

  return fields.map(({ id, label }) =>
    filterHelper.accessor(id, {
      type: "date",
      label,
      format: "date",
      options: PRESETS.map(({ label: presetLabel, days }) => ({
        label: presetLabel,
        value: { $gte: startOfDayDaysAgo(days) },
      })),
    })
  )
}

type FilterOption = { label: string; value: string }

/** Multi-select filter; the value reaches `useData` as a string array. */
export const createSelectFilter = (
  id: string,
  label: string,
  options: FilterOption[]
): DataTableFilter =>
  createDataTableFilterHelper<Record<string, string>>().accessor(id, {
    type: "multiselect",
    label,
    options,
  })

/** Single-choice filter (e.g. yes/no); the value is one string. */
export const createRadioFilter = (
  id: string,
  label: string,
  options: FilterOption[]
): DataTableFilter =>
  createDataTableFilterHelper<Record<string, string>>().accessor(id, {
    type: "radio",
    label,
    options,
  })
