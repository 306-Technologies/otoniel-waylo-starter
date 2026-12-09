import { useEffect, useRef, useState } from "react"

/**
 * Keeps a responsive local search input while delaying the URL commit (which
 * triggers a refetch). External URL changes, such as a view switch or back
 * navigation, are adopted unless the user is mid-edit.
 */
export const useDebouncedSearch = (
  urlValue: string,
  commit: (value: string) => void,
  delayMs: number
) => {
  const [input, setInput] = useState(urlValue)
  const lastUrlValueRef = useRef(urlValue)

  useEffect(() => {
    setInput((current) =>
      current === lastUrlValueRef.current ? urlValue : current
    )
    lastUrlValueRef.current = urlValue
  }, [urlValue])

  useEffect(() => {
    if (input === urlValue) {
      return
    }

    const timeout = setTimeout(() => commit(input), delayMs)

    return () => clearTimeout(timeout)
  }, [commit, delayMs, input, urlValue])

  return {
    input,
    setInput,
    isPending: input.trim() !== urlValue.trim(),
  }
}
