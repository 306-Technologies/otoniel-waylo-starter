import { retrieveCustomer } from "@/lib/data/customer"
import { fetchQuotePreview } from "@/lib/data/quotes"
import { FEATURES } from "@/lib/features"
import AccountSpinner from "@/modules/account/components/account-spinner"
import {
  QuoteActions,
  QuoteBadge,
  QuoteSubtitle,
  QuoteTitle,
} from "@/modules/account/components/quote-detail/header"
import QuoteItems from "@/modules/account/components/quote-detail/quote-items"
import QuoteMessages from "@/modules/account/components/quote-detail/quote-messages"
import QuoteStatus from "@/modules/account/components/quote-detail/quote-status"
import RequestedBy from "@/modules/account/components/quote-detail/requested-by"
import { createFileRoute, getRouteApi, notFound } from "@tanstack/react-router"

const mainRoute = getRouteApi("/$countryCode/_main")

// Only a missing or hidden quote is a 404. Anything else (quotes switched off,
// a server error) goes to the error boundary.
const isNotFound = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  "status" in error &&
  error.status === 404

export const Route = createFileRoute(
  "/$countryCode/_main/account/_dashboard/quotes/details/$id"
)({
  staticData: {
    accountHeader: {
      title: "Quote",
      Title: QuoteTitle,
      Badge: QuoteBadge,
      Subtitle: QuoteSubtitle,
      Actions: QuoteActions,
      back: { href: "/account/quotes", label: "Back to quotes" },
      ownCards: true,
    },
  },
  loader: async ({ params }) => {
    const customer = await retrieveCustomer()

    if (!customer || !FEATURES.quotes) {
      throw notFound()
    }

    const { quote } = await fetchQuotePreview(params.id).catch(
      (error: unknown) => {
        if (isNotFound(error)) {
          return { quote: null }
        }
        throw error
      }
    )

    if (!quote) {
      throw notFound()
    }

    const { order_preview: preview, ...rest } = quote

    return {
      quote: rest,
      preview,
      customerId: customer.id,
      // Whether the buyer's role has `shop`. Only hides actions; the backend checks every call.
      canAct: customer.employee?.permissions.includes("shop") ?? false,
    }
  },
  head: ({ loaderData }) =>
    loaderData
      ? {
          meta: [
            { title: `Quote #${loaderData.quote.draft_order.display_id}` },
          ],
        }
      : {},
  pendingComponent: AccountSpinner,
  component: QuoteDetailsPage,
})

/** Figma "Account page · Workshop · Quote detail". */
function QuoteDetailsPage() {
  const { quote, preview, canAct } = Route.useLoaderData()
  const { credit } = mainRoute.useLoaderData()

  return (
    <div
      className="grid items-start gap-4 xlarge:grid-cols-cart"
      data-testid="quote-details-container"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <QuoteItems quote={quote} preview={preview} />
        <QuoteMessages quote={quote} preview={preview} canWrite={canAct} />
      </div>
      <div className="flex flex-col gap-4">
        <QuoteStatus quote={quote} />
        <RequestedBy quote={quote} credit={credit ?? null} />
      </div>
    </div>
  )
}
