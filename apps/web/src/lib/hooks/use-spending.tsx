import { retrieveSpending } from "@/lib/data/companies"
import { FEATURES } from "@/lib/features"
import { isOverSpendingLimit } from "@/lib/util/check-spending-limit"
import { B2BCustomer, EmployeeSpending } from "@/types"
import { useEffect, useState } from "react"

// `cart` only needs its currency to read the limit, so a page without a cart can pass
// `{ currency_code }` from the region. `total` is compared with what's left.
export const useSpending = (
  cart: { id?: string; currency_code: string; total?: number } | null,
  customer: B2BCustomer | null,
) => {
  const [loaded, setLoaded] = useState<{
    key: string
    spending: EmployeeSpending | null
  } | null>(null)
  const enabled = FEATURES.spendingLimits && !!customer?.employee && !!cart
  const currencyCode = cart?.currency_code
  const key = `${cart?.id}:${currencyCode}`

  useEffect(() => {
    if (!enabled || !currencyCode) {
      return
    }

    let current = true
    retrieveSpending(currencyCode)
      .then((result) => current && setLoaded({ key, spending: result }))
      .catch(() => current && setLoaded({ key, spending: null }))

    return () => {
      current = false
    }
  }, [enabled, currencyCode, key])

  const spending = enabled && loaded?.key === key ? loaded.spending : null

  // Over a `require_approval` limit the cart goes to approval, so the buyer
  // must still reach checkout to request it.
  const sentToApproval =
    FEATURES.approvals && spending?.over_limit_action === "require_approval"

  return {
    spending,
    spendLimitExceeded:
      !sentToApproval && isOverSpendingLimit(cart?.total, spending),
  }
}
