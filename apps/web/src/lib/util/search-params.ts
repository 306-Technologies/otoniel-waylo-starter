export type SearchParams = Record<string, string | string[]>

export const parseSearch = (searchStr: string): SearchParams => {
  const params = new URLSearchParams(searchStr)
  const search: SearchParams = {}

  for (const key of new Set(params.keys())) {
    const values = params.getAll(key)
    search[key] = values.length > 1 ? values : values[0]
  }

  return search
}

export const stringifySearch = (search: Record<string, unknown>): string => {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null) {
      continue
    }

    for (const item of Array.isArray(value) ? value : [value]) {
      params.append(key, String(item))
    }
  }

  const searchStr = params.toString()

  return searchStr ? `?${searchStr}` : ""
}

export const searchString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined
