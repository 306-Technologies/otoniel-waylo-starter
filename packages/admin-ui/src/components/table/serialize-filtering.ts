import type { DataTableFilteringState } from "@medusajs/ui"

/**
 * Converts Medusa's DataTableFilteringState into flat query params.
 *
 * Medusa's `useDataTable` sets `manualFiltering: true`, so it never applies
 * column filters to the rows — a table that holds `filtering` in state and
 * does not forward it to the server has a filter menu that does nothing.
 * This is the forwarding step.
 *
 * Shapes it handles:
 *  - `string`                       → as-is
 *  - `string[]`                     → comma-joined
 *  - `{ $gte, $lte, ... }`          → JSON, matching the date-range params the
 *                                     admin routes already parse
 *  - `{ operator: [...] }`          → comma-joined operator payload
 */
export const serializeFiltering = (
  filtering: DataTableFilteringState
): Record<string, string> => {
  const params: Record<string, string> = {}

  for (const [key, raw] of Object.entries(filtering ?? {})) {
    if (raw === undefined || raw === null || raw === "") {
      continue
    }

    if (typeof raw === "string") {
      params[key] = raw
      continue
    }

    if (Array.isArray(raw)) {
      if (raw.length > 0) {
        params[key] = raw.join(",")
      }
      continue
    }

    if (typeof raw === "object") {
      const entries = Object.entries(raw as Record<string, unknown>).filter(
        ([, value]) => value !== undefined && value !== null && value !== ""
      )

      if (entries.length === 0) {
        continue
      }

      // Comparison operators ($gte/$lte/...) go to the server as JSON; anything
      // else is a single-key operator wrapper around a value or list.
      const isComparison = entries.every(([name]) => name.startsWith("$"))

      if (isComparison) {
        params[key] = JSON.stringify(Object.fromEntries(entries))
        continue
      }

      const entry = entries[0]
      if (!entry) {
        continue
      }

      const [, value] = entry
      params[key] = Array.isArray(value) ? value.join(",") : String(value)
    }
  }

  return params
}
