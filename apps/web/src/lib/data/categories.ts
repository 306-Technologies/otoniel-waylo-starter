import * as categories from "@/lib/data/server/categories"
import { createServerFn } from "@tanstack/react-start"

const listCategoriesFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((query: Record<string, string | number> | undefined) => query)
  .handler(({ data }) => categories.listCategories(data))

const getCategoryByHandleFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((handle: string[]) => handle)
  .handler(({ data }) => categories.getCategoryByHandle(data))

export const listCategories = (query?: Record<string, string | number>) =>
  listCategoriesFn({ data: query })

export const getCategoryByHandle = (categoryHandle: string[]) =>
  getCategoryByHandleFn({ data: categoryHandle })
