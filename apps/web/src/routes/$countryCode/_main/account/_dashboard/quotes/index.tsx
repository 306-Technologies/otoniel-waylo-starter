import { fetchQuotes } from "@/lib/data/quotes"
import { FEATURES } from "@/lib/features"
import AccountSpinner from "@/modules/account/components/account-spinner"
import AllQuotes from "@/modules/account/components/quotes-page/all-quotes"
import {
  QuotesSubtitle,
  StartQuoteButton,
} from "@/modules/account/components/quotes-page/header"
import { createFileRoute, notFound } from "@tanstack/react-router"

// The route's page limit. The filters and the open-quote summary run over these.
const QUOTES_TO_LOAD = 100

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/quotes/"
)({
  staticData: {
    accountHeader: {
      title: "Quotes",
      Subtitle: QuotesSubtitle,
      Actions: StartQuoteButton,
      ownCards: true,
    },
  },
  loader: async ({ context }) => {
    if (!FEATURES.quotes || !context.catalogAccess.canOrder) {
      throw notFound()
    }

    const { quotes } = await fetchQuotes({ limit: QUOTES_TO_LOAD })

    return { quotes: quotes ?? [] }
  },
  head: () => ({ meta: [{ title: "Quotes" }] }),
  pendingComponent: AccountSpinner,
  component: Quotes,
})

/** Figma "Account page · Workshop · Quotes". */
function Quotes() {
  const { quotes } = Route.useLoaderData()

  return (
    <div data-testid="quotes-page-wrapper">
      <AllQuotes quotes={quotes} />
    </div>
  )
}
