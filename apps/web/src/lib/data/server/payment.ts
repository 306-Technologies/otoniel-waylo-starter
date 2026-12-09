import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { isManual, isWayloPayGateway, PAY_BY_INVOICE } from "@/lib/constants"
import { canPayByInvoice } from "@/lib/data/server/companies"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import { acceptConfig } from "@/lib/waylo-pay/accept-js"
import { HttpTypes } from "@medusajs/types"

// Pay by invoice is only offered to buyers whose company has active net
// terms. Checkout refuses it otherwise; this only hides the option. Medusa's
// system provider is for tests (ADR 0010): it leaves an order unpaid with no
// net terms checks, so it is only offered in development.
export const listCartPaymentMethods = async (regionId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const [providers, invoiceAllowed] = await Promise.all([
    sdk.client
      .fetch<HttpTypes.StorePaymentProviderListResponse>(
        `/store/payment-providers`,
        {
          method: "GET",
          query: { region_id: regionId },
          headers,
        }
      )
      .then(({ payment_providers }) => payment_providers)
      .catch(() => {
        return null
      }),
    canPayByInvoice().catch(() => false),
  ])

  const cardFormReady = acceptConfig() !== null

  return (
    providers?.filter(
      (provider) =>
        (invoiceAllowed || provider.id !== PAY_BY_INVOICE) &&
        (cardFormReady || !isWayloPayGateway(provider.id)) &&
        (process.env.NODE_ENV === "development" || !isManual(provider.id))
    ) ?? null
  )
}
