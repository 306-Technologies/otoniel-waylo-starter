import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import medusaError from "@/lib/util/medusa-error"
import { CurrentEmployee } from "@/types"
import { B2BCustomer } from "@/types/global"
import { HttpTypes } from "@medusajs/types"
import { redirect } from "@tanstack/react-router"
import {
  createCompany,
  listEmployees,
  retrieveMembership,
  retrieveMyCompany,
} from "./companies"
import {
  getAuthHeaders,
  getCartId,
  removeAuthToken,
  removeCartId,
  setAuthToken,
} from "./cookies"

// Builds the B2B Starter customer shape (`customer.employee`) from the
// company routes: membership for the role and permissions, the company, and
// the employee list when the role may manage employees.
const retrieveCurrentEmployee = async (
  customer: HttpTypes.StoreCustomer,
): Promise<CurrentEmployee | null> => {
  const membership = await retrieveMembership()
  if (!membership || membership.status !== "active") return null

  const [company, employees] = await Promise.all([
    retrieveMyCompany(),
    membership.permissions.includes("manage_employees")
      ? listEmployees()
      : Promise.resolve(undefined),
  ])
  if (!company) return null

  return {
    id: membership.employee_id,
    company_id: membership.company_id,
    customer_id: customer.id,
    role: membership.role,
    status: membership.status,
    permissions: membership.permissions,
    is_admin: membership.role === "owner" || membership.role === "admin",
    customer: {
      id: customer.id,
      email: customer.email,
      first_name: customer.first_name ?? null,
      last_name: customer.last_name ?? null,
      phone: customer.phone ?? null,
    },
    company: { ...company, employees },
  }
}

export const retrieveCustomer = async (): Promise<B2BCustomer | null> => {
  const headers = await getAuthHeaders()

  if (!("authorization" in headers)) return null

  try {
    const { customer } = await sdk.client.fetch<{
      customer: HttpTypes.StoreCustomer & { orders?: HttpTypes.StoreOrder[] }
    }>(`/store/customers/me`, {
      method: "GET",
      query: {
        fields: "*orders",
      },
      headers,
    })

    return { ...customer, employee: await retrieveCurrentEmployee(customer) }
  } catch {
    return null
  }
}

export const updateCustomer = async (body: HttpTypes.StoreUpdateCustomer) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const updateRes = await sdk.store.customer
    .update(body, {}, headers)
    .then(({ customer }) => customer)
    .catch(medusaError)

  return updateRes
}

export async function signup(
  _currentState: unknown,
  formData: FormData,
): Promise<string | null> {
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  try {
    const registrationToken = await sdk.auth.register("customer", "emailpass", {
      email,
      password,
    })

    // Creates the customer, the company and its owner in one call.
    await createCompany(
      {
        company: {
          name: formData.get("company_name") as string,
          email,
          phone: (formData.get("company_phone") as string) || null,
          tax_id: (formData.get("company_tax_id") as string) || null,
          currency_code: (formData.get("currency_code") as string) || undefined,
        },
        customer: {
          email,
          first_name: (formData.get("first_name") as string) || null,
          last_name: (formData.get("last_name") as string) || null,
          phone: (formData.get("phone") as string) || null,
        },
      },
      registrationToken as string,
    )

    const loginToken = await sdk.auth.login("customer", "emailpass", {
      email,
      password,
    })

    await setAuthToken(loginToken as string)

    await transferCart()

    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

export async function login(_currentState: unknown, formData: FormData) {
  const email = formData.get("email") as string
  const password = formData.get("password") as string

  try {
    await sdk.auth
      .login("customer", "emailpass", { email, password })
      .then(async (token) => {
        setAuthToken(token as string)
      })
  } catch (error: any) {
    return error.toString()
  }

  try {
    await transferCart()
  } catch (error: any) {
    return error.toString()
  }
}

export async function signout(countryCode: string) {
  await sdk.auth.logout()
  removeAuthToken()

  // remove next line if want the cart to persist after logout
  await removeCartId()

  throw redirect({ href: `/${countryCode}/account` })
}

export async function transferCart() {
  const cartId = await getCartId()

  if (!cartId) {
    return
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.cart.transferCart(cartId, {}, headers)
}

export const addCustomerAddress = async (
  _currentState: unknown,
  formData: FormData,
): Promise<any> => {
  const address = {
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    company: formData.get("company") as string,
    address_1: formData.get("address_1") as string,
    address_2: formData.get("address_2") as string,
    city: formData.get("city") as string,
    postal_code: formData.get("postal_code") as string,
    province: formData.get("province") as string,
    country_code: formData.get("country_code") as string,
    phone: formData.get("phone") as string,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .createAddress(address, {}, headers)
    .then(async () => {
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}

export const deleteCustomerAddress = async (
  addressId: string,
): Promise<void> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  await sdk.store.customer
    .deleteAddress(addressId, headers)
    .then(async () => {
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}

export const updateCustomerAddress = async (
  formData: FormData,
): Promise<any> => {
  const addressId = formData.get("address_id") as string

  const address = {
    first_name: formData.get("first_name") as string,
    last_name: formData.get("last_name") as string,
    company: formData.get("company") as string,
    address_1: formData.get("address_1") as string,
    address_2: formData.get("address_2") as string,
    city: formData.get("city") as string,
    postal_code: formData.get("postal_code") as string,
    province: formData.get("province") as string,
    country_code: formData.get("country_code") as string,
    phone: formData.get("phone") as string,
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.store.customer
    .updateAddress(addressId, address, {}, headers)
    .then(async () => {
      return { success: true, error: null }
    })
    .catch((err) => {
      return { success: false, error: err.toString() }
    })
}
