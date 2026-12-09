import { mutate } from "@/lib/data/mutate"
import * as savedCarts from "@/lib/data/server/saved-carts"
import { createServerFn } from "@tanstack/react-start"

const listSavedCartsFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => savedCarts.listSavedCarts())

const retrieveSavedCartFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => savedCarts.retrieveSavedCart(data))

const saveCurrentCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((name: string) => name)
  .handler(({ data }) => savedCarts.saveCurrentCart(data))

const updateSavedCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { id: string; name?: string; shared?: boolean }) => data)
  .handler(({ data }) => savedCarts.updateSavedCart(data))

const deleteSavedCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => savedCarts.deleteSavedCart(data))

const openSavedCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => savedCarts.openSavedCart(data))

const copySavedCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { id: string; countryCode: string }) => data)
  .handler(({ data }) => savedCarts.copySavedCart(data))

export const listSavedCarts = () => listSavedCartsFn()
export const retrieveSavedCart = (id: string) => retrieveSavedCartFn({ data: id })
export const saveCurrentCart = (name: string) => mutate(() => saveCurrentCartFn({ data: name }))
export const updateSavedCart = (data: { id: string; name?: string; shared?: boolean }) =>
  mutate(() => updateSavedCartFn({ data }))
export const deleteSavedCart = (id: string) => mutate(() => deleteSavedCartFn({ data: id }))
export const openSavedCart = (id: string) => mutate(() => openSavedCartFn({ data: id }))
export const copySavedCart = (data: { id: string; countryCode: string }) => mutate(() => copySavedCartFn({ data }))
