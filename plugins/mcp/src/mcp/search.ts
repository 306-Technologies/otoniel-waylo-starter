import type { Api, Operation } from "./types"

const FIELD_WEIGHTS = [
  ["path", 3],
  ["summary", 3],
  ["operation_id", 2],
  ["tags", 2],
  ["description", 1],
] as const

function singular(word: string): string {
  if (word.endsWith("ies")) {
    return `${word.slice(0, -3)}y`
  }
  if (/(ss|us|is|x|ch|sh)es$/.test(word)) {
    return word.slice(0, -2)
  }
  if (/(ss|us|is)$/.test(word)) {
    return word
  }
  return word.replace(/s$/, "")
}

function words(text: string): string[] {
  return text
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(singular)
}

function fieldWords(operation: Operation, field: (typeof FIELD_WEIGHTS)[number][0]) {
  const value = operation[field]
  return new Set(words(Array.isArray(value) ? value.join(" ") : value ?? ""))
}

// Ranks by how many query words an operation matches, weighted by where
// they match. An operation has to match at least one word.
export function searchOperations(
  operations: Operation[],
  input: { query: string; api?: Api; limit?: number }
): Operation[] {
  const terms = [...new Set(words(input.query))]
  const scored = operations
    .filter((operation) => !input.api || operation.api === input.api)
    .map((operation) => {
      const fields = FIELD_WEIGHTS.map(
        ([field, weight]) => [fieldWords(operation, field), weight] as const
      )
      let matched = 0
      let score = 0
      for (const term of terms) {
        const weights = fields.filter(([set]) => set.has(term)).map(([, weight]) => weight)
        if (weights.length) {
          matched += 1
          score += Math.max(...weights)
        }
      }
      return { operation, matched, score }
    })
    .filter((entry) => entry.matched > 0)

  scored.sort(
    (a, b) =>
      b.matched - a.matched ||
      b.score - a.score ||
      a.operation.path.length - b.operation.path.length
  )

  return scored.slice(0, input.limit ?? 10).map((entry) => entry.operation)
}
