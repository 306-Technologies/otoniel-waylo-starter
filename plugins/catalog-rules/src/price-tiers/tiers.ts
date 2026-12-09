export type TierRange = { min_quantity: number; max_quantity: number | null }

export type TierInput = TierRange & { amount: number }

export type StoredTier = TierInput & { id: string }

export type TierProblem = { index: number; message: string }

export type TierChanges = {
  create: TierInput[]
  update: StoredTier[]
  delete: string[]
}

export type PricePoint = { quantity: number; amount: number | null }

const byMin = <T extends TierRange>(a: T, b: T) => a.min_quantity - b.min_quantity

const describe = ({ min_quantity, max_quantity }: TierRange) =>
  max_quantity === null ? `${min_quantity}+` : `${min_quantity}-${max_quantity}`

export function tierProblem(tiers: TierRange[]): TierProblem | null {
  const reversed = tiers.findIndex((tier) => tier.max_quantity !== null && tier.max_quantity < tier.min_quantity)
  if (reversed !== -1) {
    return { index: reversed, message: "The maximum quantity can't be below the minimum quantity" }
  }
  const sorted = tiers.map((tier, index) => ({ ...tier, index })).sort(byMin)
  for (let i = 1; i < sorted.length; i++) {
    const previous = sorted[i - 1]
    const current = sorted[i]
    if (previous.max_quantity === null || previous.max_quantity >= current.min_quantity) {
      return { index: current.index, message: `${describe(current)} overlaps ${describe(previous)}` }
    }
  }
  return null
}

// Existing prices are reused in order, so a tier keeps its price ID when only its amount or range changes.
export function planTierChanges(existing: StoredTier[], wanted: TierInput[]): TierChanges {
  const stored = [...existing].sort(byMin)
  const next = [...wanted].sort(byMin)
  return {
    update: next.slice(0, stored.length).map((tier, i) => ({ ...tier, id: stored[i].id })),
    create: next.slice(stored.length),
    delete: stored.slice(next.length).map(({ id }) => id),
  }
}

// The quantities where a price can change: 1, each range's start and the quantity after each range's end.
export function priceBreakpoints(ranges: { min_quantity: number | null; max_quantity: number | null }[]): number[] {
  const points = new Set([1])
  for (const range of ranges) {
    if (range.min_quantity !== null && range.min_quantity > 1) {
      points.add(range.min_quantity)
    }
    if (range.max_quantity !== null) {
      points.add(range.max_quantity + 1)
    }
  }
  return [...points].sort((a, b) => a - b)
}

// Turns the price at each breakpoint into ranges, merging neighbours with the same price. A quantity
// without a price ends the range before it.
export function tiersFromPoints(points: PricePoint[]): TierInput[] {
  const tiers: TierInput[] = []
  for (const point of [...points].sort((a, b) => a.quantity - b.quantity)) {
    const last = tiers[tiers.length - 1]
    const open = last && last.max_quantity === null ? last : undefined
    if (open && open.amount === point.amount) {
      continue
    }
    if (open) {
      open.max_quantity = point.quantity - 1
    }
    if (point.amount !== null) {
      tiers.push({ min_quantity: point.quantity, max_quantity: null, amount: point.amount })
    }
  }
  return tiers
}
