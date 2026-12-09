const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

// Every value at a dotted path. Lists are walked, so `items.product_id`
// returns each item's product id.
export function valuesAt(source: unknown, path: string): unknown[] {
  let current: unknown[] = [source]
  for (const segment of path.split(".")) {
    current = current.flatMap((value) => {
      const list = Array.isArray(value) ? value : [value]
      return list.flatMap((entry) =>
        isRecord(entry) && segment in entry ? [entry[segment]] : []
      )
    })
  }
  return current.flatMap((value) => (Array.isArray(value) ? value : [value]))
}
