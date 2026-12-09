import * as search from "@/lib/data/server/search"
import { createServerFn } from "@tanstack/react-start"

const MAX_BODY_LENGTH = 20_000

const searchStoreFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { body: search.SearchBody }) => {
    if (JSON.stringify(data.body).length > MAX_BODY_LENGTH) {
      throw new Error("Search request is too large")
    }
    return data
  })
  .handler(({ data }) => search.searchStore(data.body))

export const searchStore = (body: search.SearchBody) =>
  searchStoreFn({ data: { body } })
