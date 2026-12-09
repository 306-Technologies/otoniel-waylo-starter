import { Photo } from "@medusajs/icons"
import { Badge, Text } from "@medusajs/ui"

import type { CellRenderer } from "./registry"
import {
  EMPTY_CELL,
  getNestedValue,
  isRecord,
  readMetadataString,
  readString,
} from "./value-utils"

const MAX_BADGES = 2

const getList = (row: unknown, field: string | undefined) => {
  const list = field ? getNestedValue(row, field) : undefined

  return Array.isArray(list) ? list : []
}

/** Counts a related list, e.g. product variants. */
export const CountRenderer: CellRenderer = (value, row, column) => {
  const list = Array.isArray(value)
    ? value
    : getList(row, readMetadataString(column.metadata, "list_field"))

  return list.length
}

/** Shows a related list as badges, e.g. sales channels or categories. */
export const BadgesRenderer: CellRenderer = (value, row, column) => {
  const list = Array.isArray(value)
    ? value
    : getList(row, readMetadataString(column.metadata, "list_field"))
  const displayField =
    readMetadataString(column.metadata, "display_field") ?? "name"

  const labels = list
    .map((item) =>
      typeof item === "string" ? item : readString(item, displayField)
    )
    .filter((label): label is string => Boolean(label))

  if (!labels.length) {
    return EMPTY_CELL
  }

  const remaining = labels.length - MAX_BADGES

  return (
    <div className="flex items-center gap-1 overflow-hidden">
      {labels.slice(0, MAX_BADGES).map((label) => (
        <Badge key={label} size="2xsmall" className="truncate">
          {label}
        </Badge>
      ))}
      {remaining > 0 && (
        <Badge size="2xsmall" color="grey">
          +{remaining}
        </Badge>
      )}
    </div>
  )
}

/**
 * Full name from `first_name`/`last_name` on the row or on a related record
 * (`metadata.name_source`), falling back to email and then a label.
 */
export const NameRenderer: CellRenderer = (_value, row, column) => {
  const source = readMetadataString(column.metadata, "name_source")
  const record = source ? getNestedValue(row, source) : row
  const name = [readString(record, "first_name"), readString(record, "last_name")]
    .filter(Boolean)
    .join(" ")

  if (name) {
    return name
  }

  return (
    readString(record, "email") ??
    readMetadataString(column.metadata, "empty_label") ??
    EMPTY_CELL
  )
}

export const AddressRenderer: CellRenderer = (_value, row, column) => {
  const field =
    readMetadataString(column.metadata, "address_field") ?? "shipping_address"
  const address = getNestedValue(row, field)

  if (!isRecord(address)) {
    return EMPTY_CELL
  }

  const locality = ["city", "province", "postal_code"]
    .map((key) => readString(address, key))
    .filter(Boolean)
    .join(", ")
  const parts = [
    readString(address, "address_1"),
    locality,
    readString(address, "country_code")?.toUpperCase(),
  ].filter(Boolean)

  return parts.length ? parts.join(" • ") : EMPTY_CELL
}

export const CountryCodeRenderer: CellRenderer = (value, row, column) => {
  const field = readMetadataString(column.metadata, "country_code_field")
  const code =
    (field ? readString(row, field) : undefined) ??
    (typeof value === "string" ? value : undefined)

  return (
    <div className="flex w-full justify-center">
      {code ? code.toUpperCase() : EMPTY_CELL}
    </div>
  )
}

const Thumbnail = ({ src, alt }: { src?: string; alt: string }) => (
  <div className="bg-ui-bg-component shadow-borders-base flex h-8 w-6 shrink-0 items-center justify-center overflow-hidden rounded-[4px]">
    {src ? (
      <img src={src} alt={alt} className="h-full w-full object-cover" />
    ) : (
      <Photo className="text-ui-fg-subtle" />
    )}
  </div>
)

export const ProductInfoRenderer: CellRenderer = (_value, row) => {
  const title = readString(row, "title") ?? EMPTY_CELL

  return (
    <div className="flex h-full w-full max-w-[250px] items-center gap-x-3 overflow-hidden">
      <Thumbnail src={readString(row, "thumbnail")} alt={title} />
      <Text size="small" className="truncate">
        {title}
      </Text>
    </div>
  )
}

export const ImageRenderer: CellRenderer = (value) => (
  <Thumbnail src={typeof value === "string" ? value : undefined} alt="" />
)
