export type UnknownRecord = Record<string, unknown>

export const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null && !Array.isArray(value)

/** Reads a dotted path such as `customer.email` from a row. */
export const getNestedValue = (source: unknown, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>(
      (current, key) => (isRecord(current) ? current[key] : undefined),
      source
    )

export const readString = (source: unknown, path: string) => {
  const value = getNestedValue(source, path)

  return typeof value === "string" && value.length > 0 ? value : undefined
}

export const readMetadataString = (
  metadata: UnknownRecord | undefined,
  key: string
) => {
  const value = metadata?.[key]

  return typeof value === "string" ? value : undefined
}

export const EMPTY_CELL = "-"
