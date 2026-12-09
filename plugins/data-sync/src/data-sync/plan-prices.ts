export type StoredPrice = {
  id: string
  currency_code: string
  amount: number
  price_list_id: string | null
  min_quantity: number | null
  max_quantity: number | null
  rules_count: number
}

export const isBasePrice = (price: StoredPrice): boolean =>
  !price.price_list_id && !price.rules_count && price.min_quantity == null && price.max_quantity == null

// A currency's base price: no price list, no rules and no quantity tier. Only the listed currencies change;
// other currencies, price list prices and tiers stay as they are.
export function pricesToWrite(
  wanted: { currency_code: string; amount: number }[],
  stored: StoredPrice[],
): { currency_code: string; amount: number }[] {
  const base = stored.filter(isBasePrice)
  return wanted.filter((price) => {
    const current = base.filter(({ currency_code }) => currency_code === price.currency_code)
    return !(current.length === 1 && current[0].amount === price.amount)
  })
}

// After new prices are added, every other base price in a currency that got a new one is replaced. A currency
// without a new base price keeps what it has, so nothing is left priceless.
export function replacedPrices(stored: StoredPrice[], added: Set<string>): string[] {
  const base = stored.filter(isBasePrice)
  const renewed = new Set(base.filter(({ id }) => added.has(id)).map(({ currency_code }) => currency_code))
  return base.filter((price) => renewed.has(price.currency_code) && !added.has(price.id)).map(({ id }) => id)
}

// The prices this write added: new since `before`, and base prices in a requested currency. `addPrices` returns the
// whole price set, so anything else in it (other currencies, price list and tier prices) is never treated as ours.
export function addedBasePrices(stored: StoredPrice[], before: Set<string>, currencies: string[]): string[] {
  const listed = new Set(currencies)
  return stored
    .filter((price) => !before.has(price.id) && isBasePrice(price) && listed.has(price.currency_code))
    .map(({ id }) => id)
}
