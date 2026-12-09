import { useSyncExternalStore } from "react"

import { isScope, type SearchScope } from "./scopes"

// Recent searches live in this browser only, newest first.
const KEY = "waylo:recent-searches"
const MAX = 5
const EMPTY: RecentSearch[] = []

export type RecentSearch = { query: string; scope: SearchScope }

let cache: RecentSearch[] | null = null
const listeners = new Set<() => void>()

const isRecent = (value: unknown): value is RecentSearch =>
  typeof value === "object" &&
  value !== null &&
  "query" in value &&
  typeof value.query === "string" &&
  "scope" in value &&
  isScope(value.scope)

const read = (): RecentSearch[] => {
  if (cache) return cache
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]")
    cache = Array.isArray(parsed) ? parsed.filter(isRecent).slice(0, MAX) : []
  } catch {
    cache = []
  }
  return cache
}

const write = (next: RecentSearch[]) => {
  cache = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // Storage can be full or blocked; the list still updates for this visit.
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useRecentSearches = () =>
  useSyncExternalStore(subscribe, read, () => EMPTY)

export const addRecentSearch = ({ query, scope }: RecentSearch) => {
  const trimmed = query.trim()
  if (!trimmed) return
  write(
    [
      { query: trimmed, scope },
      ...read().filter(
        (search) => search.query.toLowerCase() !== trimmed.toLowerCase()
      ),
    ].slice(0, MAX)
  )
}

export const clearRecentSearches = () => write([])
