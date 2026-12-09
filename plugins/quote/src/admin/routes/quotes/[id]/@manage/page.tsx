import { RouteFocusModal } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import { ManageQuoteForm } from "../../../../features/quotes/components/manage-quote-form"
import { useQuote } from "../../../../features/quotes/queries"
import { canEditQuote } from "../../../../features/quotes/quote-status"

const ManageQuotePage = () => {
  const { id = "" } = useParams()
  const { data, error } = useQuote(id)

  if (error) {
    throw error
  }

  return (
    <RouteFocusModal prev={`/quotes/${id}`}>
      {data &&
        (canEditQuote(data.quote.status) ? (
          <ManageQuoteForm quote={data.quote} />
        ) : (
          <RouteFocusModal.Body className="flex items-center justify-center">
            <Text size="small" className="text-ui-fg-subtle">
              Only quotes awaiting you can be edited.
            </Text>
          </RouteFocusModal.Body>
        ))}
    </RouteFocusModal>
  )
}

export default ManageQuotePage
