const DAY_MS = 24 * 60 * 60 * 1000

export function netTermsDueAt(placedAt: Date, termsDays: number): Date {
  return new Date(placedAt.getTime() + termsDays * DAY_MS)
}
