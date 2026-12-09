import { mutate } from "@/lib/data/mutate"
import * as quotes from "@/lib/data/server/quotes"
import { QuoteFilterParams, StoreCreateQuoteMessage } from "@/types"
import { createServerFn } from "@tanstack/react-start"

const createQuoteFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((message: string | undefined) => message)
  .handler(({ data }) => quotes.createQuote(data))

const fetchQuotesFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((query: QuoteFilterParams | undefined) => query)
  .handler(({ data }) => quotes.fetchQuotes(data))

const fetchQuotePreviewFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => quotes.fetchQuotePreview(data))

const quoteActionFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(
    (data: { id: string; action: "accept" | "reject" | "request-changes" }) =>
      data
  )
  .handler(({ data }) => {
    switch (data.action) {
      case "accept":
        return quotes.acceptQuote(data.id)
      case "reject":
        return quotes.rejectQuote(data.id)
      case "request-changes":
        return quotes.requestQuoteChanges(data.id)
    }
  })

const createQuoteMessageFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { id: string; body: StoreCreateQuoteMessage }) => data)
  .handler(({ data }) => quotes.createQuoteMessage(data.id, data.body))

export const createQuote = (message?: string) =>
  mutate(() => createQuoteFn({ data: message }))

export const fetchQuotes = (query?: QuoteFilterParams) =>
  fetchQuotesFn({ data: query })

export const fetchQuotePreview = (id: string) =>
  fetchQuotePreviewFn({ data: id })

export const acceptQuote = (id: string) =>
  mutate(() => quoteActionFn({ data: { id, action: "accept" } }))

export const rejectQuote = (id: string) =>
  mutate(() => quoteActionFn({ data: { id, action: "reject" } }))

export const requestQuoteChanges = (id: string) =>
  mutate(() => quoteActionFn({ data: { id, action: "request-changes" } }))

export const createQuoteMessage = (id: string, body: StoreCreateQuoteMessage) =>
  mutate(() => createQuoteMessageFn({ data: { id, body } }))
