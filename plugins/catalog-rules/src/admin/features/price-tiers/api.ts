import { sdk } from "../../lib/sdk"
import type { PriceListOption, PriceTier, SetPriceTiers } from "./types"

const path = (variantId: string) => `/admin/product-variants/${encodeURIComponent(variantId)}/price-tiers`

export const priceTiersApi = {
  list: (variantId: string) => sdk.client.fetch<{ price_tiers: PriceTier[] }>(path(variantId)),
  set: (variantId: string, body: SetPriceTiers) =>
    sdk.client.fetch<{ price_tiers: PriceTier[] }>(path(variantId), { method: "POST", body }),
  priceLists: async (): Promise<PriceListOption[]> => {
    const { price_lists } = await sdk.admin.priceList.list({ limit: 100, fields: "id,title" })
    return price_lists.map(({ id, title }) => ({ id, title }))
  },
  currencies: async (): Promise<string[]> => {
    const { stores } = await sdk.admin.store.list({ fields: "supported_currencies.currency_code" })
    return (stores[0]?.supported_currencies ?? []).map(({ currency_code }) => currency_code)
  },
}
