import * as collections from "@/lib/data/server/collections"
import { createServerFn } from "@tanstack/react-start"

const listCollectionsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((queryParams: Record<string, string>) => queryParams)
  .handler(({ data }) => collections.listCollections(data))

const getCollectionByHandleFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((handle: string) => handle)
  .handler(({ data }) => collections.getCollectionByHandle(data))

export const listCollections = (queryParams: Record<string, string> = {}) =>
  listCollectionsFn({ data: queryParams })

export const getCollectionByHandle = (handle: string) =>
  getCollectionByHandleFn({ data: handle })
