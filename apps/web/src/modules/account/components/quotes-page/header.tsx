import { convertToLocale } from "@/lib/util/money"
import { openQuotesSummary } from "@/lib/util/quote-filters"
import { RequestQuoteConfirmation } from "@/modules/quotes/components/request-quote-confirmation"
import { RequestQuotePrompt } from "@/modules/quotes/components/request-quote-prompt"
import { getRouteApi, useMatch } from "@tanstack/react-router"
import { FileTextIcon } from "lucide-react"
import { forwardRef, type FC } from "react"

const mainRoute = getRouteApi("/$countryCode/_main")

// The account layout renders these before the page's loader data may be ready (SSR, pending
// navigation), so read it without throwing and render nothing until it arrives.
const useQuotes = () =>
  useMatch({
    from: "/$countryCode/_main/account/_dashboard/quotes/",
    shouldThrow: false,
  })?.loaderData?.quotes

// Typed as FC: the route names these in its staticData, so inferring them from its loader
// data would be circular.

/** "3 open · €3,839.00 · all awaiting the seller" under the Quotes title. */
export const QuotesSubtitle: FC = () => {
  const quotes = useQuotes()
  if (!quotes) return null
  return (
    <>
      {openQuotesSummary(quotes, (amount, currency_code) =>
        convertToLocale({ amount, currency_code })
      )}
    </>
  )
}

const StartButton = forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>((props, ref) => (
  <button
    ref={ref}
    type="button"
    {...props}
    className="flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-ui font-semibold text-background outline-none transition-opacity hover:opacity-90 focus-visible:shadow-focus"
    data-testid="start-quote-button"
  >
    <FileTextIcon aria-hidden size={14} />
    Start a quote
  </button>
))
StartButton.displayName = "StartButton"

/**
 * Requests a quote for the cart, as the top bar's Quote button does. With an empty cart it
 * explains how to fill one first.
 */
export const StartQuoteButton: FC = () => {
  const { cart } = mainRoute.useLoaderData()

  return cart?.items?.length ? (
    <RequestQuoteConfirmation cart={cart}>
      <StartButton />
    </RequestQuoteConfirmation>
  ) : (
    <RequestQuotePrompt signedIn>
      <StartButton />
    </RequestQuotePrompt>
  )
}
