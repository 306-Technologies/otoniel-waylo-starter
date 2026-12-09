import type { HttpTypes } from "@medusajs/types"

import type { ColumnVisibility } from "../types"
import { getEntityDefaultFields } from "./entity-defaults"

const isVisible = (
  column: HttpTypes.AdminColumn,
  visibleColumns: ColumnVisibility
) =>
  Object.keys(visibleColumns).length > 0
    ? visibleColumns[column.field] === true
    : column.default_visible

/**
 * Builds the `fields` param for the list request: the entity defaults plus
 * whatever the visible columns need (computed columns list their inputs).
 */
export const calculateRequiredFields = (
  entity: string,
  apiColumns: HttpTypes.AdminColumn[] | undefined,
  visibleColumns: ColumnVisibility
) => {
  const defaults = getEntityDefaultFields(entity)

  if (!apiColumns?.length) {
    return defaults.formatted
  }

  const required = new Set<string>()

  apiColumns
    .filter((column) => isVisible(column, visibleColumns))
    .forEach((column) => {
      if (column.computed) {
        column.computed.required_fields.forEach((field) => required.add(field))
        column.computed.optional_fields.forEach((field) => required.add(field))
        return
      }

      required.add(column.field)
    })

  const additional = Array.from(required).filter((field) => {
    if (!field.includes(".")) {
      return !defaults.properties.includes(field)
    }

    const [relation] = field.split(".")

    return !defaults.relations.some(
      (defaultRelation) =>
        defaultRelation === `*${relation}` ||
        defaultRelation.startsWith(`${relation}.`)
    )
  })

  return additional.length
    ? `${defaults.formatted},${additional.join(",")}`
    : defaults.formatted
}
