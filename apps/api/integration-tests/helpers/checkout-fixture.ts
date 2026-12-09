import type {
  IApiKeyModuleService,
  IStoreModuleService,
  MedusaContainer,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import {
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"

// The test runner types `api` as any; this is the slice the helpers use.
type TestApi = {
  post: <T>(
    url: string,
    body?: unknown,
    config?: { headers?: Record<string, string> }
  ) => Promise<{ data: T }>
}

type CompleteResult =
  | { type: "order"; order: { id: string } }
  | { type: "cart"; error: { message: string; type?: string; code?: string } }

// The least a store needs to sell one item: USD as a store currency, a sales
// channel behind a publishable key, a US region on Medusa's system payment
// provider and pay by invoice, and a published product with a USD price and
// no stock tracking. Test-only.
export async function createCheckoutFixture(container: MedusaContainer) {
  await supportCurrency(container, "usd")
  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "Test store" }] },
  })
  const apiKeys = container.resolve<IApiKeyModuleService>(Modules.API_KEY)
  const key = await apiKeys.createApiKeys({
    title: "Test storefront",
    type: "publishable",
    created_by: "test",
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: { id: key.id, add: [salesChannel.id] },
  })
  const {
    result: [region],
  } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "United States",
          currency_code: "usd",
          countries: ["us"],
          payment_providers: ["pp_system_default", "pp_invoice_waylo-pay"],
        },
      ],
    },
  })
  const {
    result: [product],
  } = await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: "Shop towel",
          status: "published",
          options: [{ title: "Size", values: ["Default"] }],
          variants: [
            {
              title: "Default",
              options: { Size: "Default" },
              manage_inventory: false,
              prices: [{ amount: 10, currency_code: "usd" }],
            },
          ],
          sales_channels: [{ id: salesChannel.id }],
        },
      ],
    },
  })

  return {
    salesChannelId: salesChannel.id,
    publishableKey: key.token,
    regionId: region.id,
    productId: product.id,
    variantId: product.variants[0].id,
  }
}

async function supportCurrency(container: MedusaContainer, code: string) {
  const stores = container.resolve<IStoreModuleService>(Modules.STORE)
  const [store] = await stores.listStores(
    {},
    { relations: ["supported_currencies"] }
  )
  const supported = store?.supported_currencies ?? []
  if (!store || supported.some((currency) => currency.currency_code === code)) {
    return
  }
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        supported_currencies: [
          ...supported.map(({ currency_code, is_default }) => ({
            currency_code,
            is_default,
          })),
          { currency_code: code },
        ],
      },
    },
  })
}

export async function createCart(
  api: TestApi,
  fixture: { regionId: string; variantId: string },
  headers: Record<string, string>,
  body: Record<string, unknown> = {}
) {
  const response = await api.post<{ cart: { id: string } }>(
    "/store/carts",
    {
      region_id: fixture.regionId,
      items: [{ variant_id: fixture.variantId, quantity: 1 }],
      ...body,
    },
    { headers }
  )
  return response.data.cart.id
}

// Pays with the system provider, or the given one, and completes the cart.
export async function checkout(
  api: TestApi,
  cartId: string,
  headers: Record<string, string>,
  providerId = "pp_system_default"
): Promise<CompleteResult> {
  const collection = await api.post<{ payment_collection: { id: string } }>(
    "/store/payment-collections",
    { cart_id: cartId },
    { headers }
  )
  await api.post(
    `/store/payment-collections/${collection.data.payment_collection.id}/payment-sessions`,
    { provider_id: providerId },
    { headers }
  )
  const completed = await api.post<CompleteResult>(
    `/store/carts/${cartId}/complete`,
    {},
    { headers }
  )
  return completed.data
}
