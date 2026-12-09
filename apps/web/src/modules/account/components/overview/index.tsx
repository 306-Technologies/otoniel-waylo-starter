import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { FEATURES } from "@/lib/features"
import { useSpending } from "@/lib/hooks/use-spending"
import { buyAgainLines } from "@/modules/layout/components/search/use-buy-again"
import type { B2BCustomer } from "@/types/global"
import type { HttpTypes } from "@medusajs/types"
import { getRouteApi } from "@tanstack/react-router"

import BuyAgain from "./buy-again"
import CompanyCard from "./company-card"
import OpenQuotes from "./open-quotes"
import RecentOrders from "./recent-orders"

const accountRoute = getRouteApi("/$countryCode/_main/account")

const BUY_AGAIN_LINES = 4

/**
 * The account overview (Figma "Account page · Workshop · Overview"): recent orders, buy again,
 * open quotes and the company.
 */
const Overview = ({
  customer,
  orders,
  region,
}: {
  customer: B2BCustomer
  orders: HttpTypes.StoreOrder[] | null
  region: HttpTypes.StoreRegion | null
}) => {
  const { credit, openQuotes: quotes } = accountRoute.useLoaderData()
  const currencyCode = region?.currency_code ?? null
  const { spending } = useSpending(
    currencyCode ? { currency_code: currencyCode } : null,
    customer
  )
  // Company employees need `shop` to check out; customers without a company can always buy.
  const { canOrder } = useCatalogAccess()
  const canShop =
    canOrder &&
    (!customer.employee || customer.employee.permissions.includes("shop"))
  const showQuotes = FEATURES.quotes && canOrder
  const allOrders = orders ?? []
  const lines = buyAgainLines(allOrders, BUY_AGAIN_LINES)
  const openQuotes = quotes?.quotes ?? []

  return (
    <div
      className="grid gap-4 xlarge:grid-cols-overview"
      data-testid="overview-page-wrapper"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <RecentOrders
          orders={allOrders}
          customer={customer}
          regionId={region?.id}
          canShop={canShop}
        />
        {region && lines.length > 0 && (
          <BuyAgain lines={lines} region={region} canShop={canShop} />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        {showQuotes && <OpenQuotes quotes={openQuotes} />}
        <CompanyCard
          customer={customer}
          credit={credit}
          spending={spending}
        />
      </div>
    </div>
  )
}

export default Overview
