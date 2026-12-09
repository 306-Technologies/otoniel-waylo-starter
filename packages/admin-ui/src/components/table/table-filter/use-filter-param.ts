import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"

type UseFilterParamOptions = {
  key: string
  prefix?: string
}

const resolveKey = (key: string, prefix?: string) =>
  prefix ? `${prefix}_${key}` : key

export const useFilterParam = ({ key, prefix }: UseFilterParamOptions) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const paramKey = resolveKey(key, prefix)
  // Must match the table's own offset key, or a prefixed table keeps its old
  // page after a filter change and lands on an out-of-range offset.
  const offsetKey = resolveKey("offset", prefix)

  const value = searchParams.get(paramKey) ?? undefined

  const set = useCallback(
    (next: string) => {
      setSearchParams((prev) => {
        const params = new URLSearchParams(prev)
        params.set(paramKey, next)
        params.delete(offsetKey)
        return params
      })
    },
    [paramKey, offsetKey, setSearchParams]
  )

  const remove = useCallback(() => {
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev)
      params.delete(paramKey)
      params.delete(offsetKey)
      return params
    })
  }, [paramKey, offsetKey, setSearchParams])

  return { value, set, remove }
}
