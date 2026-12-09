import type { HttpTypes } from "@medusajs/types"

/** Same key shape as the Medusa dashboard's views keys. */
export const viewsQueryKeys = {
  all: ["views"] as const,
  columns: (entity: string) => [...viewsQueryKeys.all, "columns", entity] as const,
  active: (entity: string) => [...viewsQueryKeys.all, "active", entity] as const,
  configurations: (
    entity: string,
    query?: HttpTypes.AdminGetViewConfigurationsParams
  ) =>
    query === undefined
      ? ([...viewsQueryKeys.all, "configurations", entity] as const)
      : ([...viewsQueryKeys.all, "configurations", entity, { query }] as const),
  detail: (id: string) => [...viewsQueryKeys.all, "detail", id] as const,
}
