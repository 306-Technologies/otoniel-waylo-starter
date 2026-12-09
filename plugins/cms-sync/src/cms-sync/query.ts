import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// Query reads by entity name from the registry. Rows stay `unknown` here: each entity's schema
// checks its own shape (entities/types.ts).
export type CatalogReader = {
  rows: (args: {
    entity: string
    fields: string[]
    ids?: string[]
    withDeleted?: boolean
    skip?: number
    take?: number
  }) => Promise<unknown[]>
}

export function catalogReader(container: MedusaContainer): CatalogReader {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  return {
    rows: async ({ entity, fields, ids, withDeleted, skip, take }) => {
      const { data } = await query.graph({
        entity,
        fields,
        ...(ids ? { filters: { id: ids } } : {}),
        ...(take === undefined
          ? {}
          : { pagination: { skip: skip ?? 0, take, order: { id: "ASC" } } }),
        ...(withDeleted ? { withDeleted: true } : {}),
      })
      const rows: unknown[] = data
      return rows
    },
  }
}

export const idOf = (row: unknown): string | null =>
  row && typeof row === "object" && "id" in row && typeof row.id === "string"
    ? row.id
    : null

export const deletedAtOf = (row: unknown): Date | null => {
  if (!row || typeof row !== "object" || !("deleted_at" in row)) return null
  const value = row.deleted_at
  if (value instanceof Date) return value
  return typeof value === "string" ? new Date(value) : null
}
