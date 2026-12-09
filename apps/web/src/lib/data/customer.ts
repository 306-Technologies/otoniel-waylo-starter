import { mutate } from "@/lib/data/mutate"
import * as customer from "@/lib/data/server/customer"
import { HttpTypes } from "@medusajs/types"
import { createServerFn } from "@tanstack/react-start"

const formData = (data: unknown) => {
  if (!(data instanceof FormData)) {
    throw new Error("Expected form data")
  }
  return data
}

const retrieveCustomerFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => customer.retrieveCustomer())

const updateCustomerFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: HttpTypes.StoreUpdateCustomer) => data)
  .handler(({ data }) => customer.updateCustomer(data))

const signupFn = createServerFn({ method: "POST", strict: { output: false } })
  .validator(formData)
  .handler(({ data }) => customer.signup(null, data))

const loginFn = createServerFn({ method: "POST", strict: { output: false } })
  .validator(formData)
  .handler(({ data }) => customer.login(null, data))

const signoutFn = createServerFn({ method: "POST", strict: { output: false } })
  .validator((countryCode: string) => countryCode)
  .handler(({ data }) => customer.signout(data))

const transferCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
}).handler(() => customer.transferCart())

const addCustomerAddressFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(formData)
  .handler(({ data }) => customer.addCustomerAddress(null, data))

const deleteCustomerAddressFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((addressId: string) => addressId)
  .handler(({ data }) => customer.deleteCustomerAddress(data))

const updateCustomerAddressFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(formData)
  .handler(({ data }) => customer.updateCustomerAddress(data))

export const retrieveCustomer = () => retrieveCustomerFn()

export const updateCustomer = (body: HttpTypes.StoreUpdateCustomer) =>
  mutate(() => updateCustomerFn({ data: body }))

export const signup = (_currentState: unknown, data: FormData) =>
  mutate(() => signupFn({ data }))

export const login = (_currentState: unknown, data: FormData) =>
  mutate(() => loginFn({ data }))

export const signout = (countryCode: string) =>
  mutate(() => signoutFn({ data: countryCode }))

export const transferCart = () => mutate(() => transferCartFn())

export const addCustomerAddress = (_currentState: unknown, data: FormData) =>
  mutate(() => addCustomerAddressFn({ data }))

export const deleteCustomerAddress = (addressId: string) =>
  mutate(() => deleteCustomerAddressFn({ data: addressId }))

export const updateCustomerAddress = (
  currentState: Record<string, unknown>,
  data: FormData
) => {
  data.set("address_id", String(currentState.addressId))
  return mutate(() => updateCustomerAddressFn({ data }))
}
