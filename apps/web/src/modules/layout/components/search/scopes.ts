export const SCOPES = [
  { value: "all", label: "All" },
  { value: "products", label: "Products" },
  { value: "skus", label: "SKUs" },
] as const

export type SearchScope = (typeof SCOPES)[number]["value"]

export const isScope = (value: unknown): value is SearchScope =>
  SCOPES.some((scope) => scope.value === value)
