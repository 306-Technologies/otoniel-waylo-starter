import type {
  IApiKeyModuleService,
  MedusaContainer,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

// The test runner types `api` as any; this is the slice the helpers use.
type TestApi = {
  post: <T>(
    url: string,
    body?: unknown,
    config?: { headers?: Record<string, string> }
  ) => Promise<{ data: T }>
}

const PASSWORD = "supersecret-test-password"

export async function createPublishableKey(container: MedusaContainer) {
  const apiKeys = container.resolve<IApiKeyModuleService>(Modules.API_KEY)
  const key = await apiKeys.createApiKeys({
    title: "Test storefront",
    type: "publishable",
    created_by: "test",
  })

  return key.token
}

// Registers a customer through the native auth routes and returns its id and
// store headers with a bearer token that carries it.
export async function signUpCustomer(
  api: TestApi,
  publishableKey: string,
  email: string
) {
  const keyHeader = { "x-publishable-api-key": publishableKey }
  const registration = await api.post<{ token: string }>(
    "/auth/customer/emailpass/register",
    { email, password: PASSWORD }
  )
  const created = await api.post<{ customer: { id: string } }>(
    "/store/customers",
    { email },
    {
      headers: {
        ...keyHeader,
        authorization: `Bearer ${registration.data.token}`,
      },
    }
  )
  const login = await api.post<{ token: string }>("/auth/customer/emailpass", {
    email,
    password: PASSWORD,
  })

  return {
    customerId: created.data.customer.id,
    headers: { ...keyHeader, authorization: `Bearer ${login.data.token}` },
  }
}
