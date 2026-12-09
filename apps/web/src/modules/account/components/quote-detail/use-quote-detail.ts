import { useMatch } from "@tanstack/react-router"

/**
 * The quote detail page's loader data. The account layout renders the header parts before it
 * may be ready (SSR, pending navigation), so this doesn't throw and they render nothing until
 * it arrives.
 */
export const useQuoteDetail = () =>
  useMatch({
    from: "/$countryCode/_main/account/_dashboard/quotes/details/$id",
    shouldThrow: false,
  })?.loaderData
