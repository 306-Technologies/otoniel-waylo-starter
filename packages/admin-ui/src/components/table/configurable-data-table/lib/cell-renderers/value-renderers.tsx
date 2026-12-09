import { Text } from "@medusajs/ui"

import { formatCurrency } from "../../../../../utils/format-currency"
import { formatDateTime } from "../../../../../utils/format"
import type { CellRenderer } from "./registry"
import {
  EMPTY_CELL,
  readMetadataString,
  readString,
} from "./value-utils"

const DEFAULT_CURRENCY = "usd"

const isEmpty = (value: unknown) =>
  value === null || value === undefined || value === ""

export const TextRenderer: CellRenderer = (value) => {
  if (isEmpty(value)) {
    return EMPTY_CELL
  }

  return typeof value === "object" ? JSON.stringify(value) : String(value)
}

export const MonoRenderer: CellRenderer = (value) =>
  isEmpty(value) ? (
    EMPTY_CELL
  ) : (
    <Text size="small" className="font-mono">
      {String(value)}
    </Text>
  )

export const DateRenderer: CellRenderer = (value) => {
  if (typeof value !== "string" || !value) {
    return EMPTY_CELL
  }

  const date = new Date(value)

  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(date)
}

export const DateTimeRenderer: CellRenderer = (value) =>
  typeof value === "string" && value ? formatDateTime(value) : EMPTY_CELL

export const BooleanRenderer: CellRenderer = (value) => {
  if (typeof value !== "boolean") {
    return EMPTY_CELL
  }

  return value ? "Yes" : "No"
}

/** Medusa v2 amounts are stored in major units, so no cent conversion. */
export const CurrencyRenderer: CellRenderer = (value, row, column) => {
  const amount = typeof value === "number" ? value : Number(value)

  if (isEmpty(value) || Number.isNaN(amount)) {
    return EMPTY_CELL
  }

  const currencyField =
    readMetadataString(column.metadata, "currency_code_field") ??
    "currency_code"
  const currency = readString(row, currencyField) ?? DEFAULT_CURRENCY

  return (
    <span className="flex w-full justify-end tabular-nums">
      {formatCurrency(amount, currency.toUpperCase())}
    </span>
  )
}

export const DisplayIdRenderer: CellRenderer = (value) =>
  isEmpty(value) ? EMPTY_CELL : `#${String(value)}`
