import { LayoutComposer } from "@medusajs/dashboard/components"
import { Container, Text } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import type { LoaderFunctionArgs } from "react-router-dom"
import { quotesApi } from "../../../features/quotes/api"
import { QuoteCustomerSection } from "../../../features/quotes/components/quote-customer-section"
import { QuoteGeneralSection } from "../../../features/quotes/components/quote-general-section"
import { QuoteMessagesSection } from "../../../features/quotes/components/quote-messages-section"
import { QuoteSummarySection } from "../../../features/quotes/components/quote-summary-section"
import { useQuote, useQuotePreview } from "../../../features/quotes/queries"
import type { QuoteResponse } from "../../../features/quotes/types"

export const loader = async ({
  params,
}: LoaderFunctionArgs): Promise<QuoteResponse> => {
  if (!params.id) {
    throw new Error("Quote ID is missing")
  }

  return quotesApi.retrieve(params.id)
}

export const handle = {
  breadcrumb: ({ data }: { data?: QuoteResponse }) =>
    data ? `#${data.quote.draft_order.display_id}` : undefined,
}

const QuotePage = () => {
  const { id = "" } = useParams()
  const { data, isLoading, isError } = useQuote(id)
  const { data: preview } = useQuotePreview(data?.quote.draft_order_id)

  if (isLoading) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Loading…
        </Text>
      </Container>
    )
  }

  if (isError || !data) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-error">
          Couldn't load quote.
        </Text>
      </Container>
    )
  }

  const { quote } = data

  return (
    <LayoutComposer
      widgetsZonePrefix="quote.details"
      preferredLayoutId="core:two-column"
      data={quote}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="QuoteGeneralSection">
              <QuoteGeneralSection quote={quote} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="QuoteSummarySection">
              <QuoteSummarySection quote={quote} preview={preview?.order} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="QuoteMessagesSection">
              <QuoteMessagesSection quote={quote} preview={preview?.order} />
            </LayoutComposer.Entry>
          </>
        ),
        side: (
          <LayoutComposer.Entry id="QuoteCustomerSection">
            <QuoteCustomerSection quote={quote} />
          </LayoutComposer.Entry>
        ),
      }}
    />
  )
}

export default QuotePage
