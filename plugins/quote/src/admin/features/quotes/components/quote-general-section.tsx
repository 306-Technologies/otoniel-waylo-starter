import { ActionMenu, SectionRow } from "@medusajs/dashboard/components"
import { PaperPlane, XCircle } from "@medusajs/icons"
import {
  Button,
  Container,
  Heading,
  Text,
  toast,
  usePrompt,
} from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { Link } from "react-router-dom"
import { useRejectQuote, useSendQuote } from "../mutations"
import { canEditQuote, canRejectQuote } from "../quote-status"
import type { AdminQuote } from "../types"
import { QuoteStatusBadge } from "./quote-status-badge"

export const QuoteGeneralSection = ({ quote }: { quote: AdminQuote }) => {
  const prompt = usePrompt()
  const send = useSendQuote(quote.id)
  const reject = useRejectQuote(quote.id)

  const confirmAndRun = async (
    title: string,
    description: string,
    confirmText: string,
    run: () => Promise<unknown>,
    done: string,
  ) => {
    if (
      !(await prompt({ title, description, confirmText, cancelText: "Cancel" }))
    ) {
      return
    }

    try {
      await run()
      toast.success(done)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Something went wrong",
      )
    }
  }

  const sendQuote = () =>
    confirmAndRun(
      "Send quote?",
      "The buyer will see these prices, and you can't edit the quote until they respond.",
      "Send",
      () => send.mutateAsync(),
      "Quote sent",
    )

  const rejectQuote = () =>
    confirmAndRun(
      "Reject quote?",
      "The buyer can't reopen a rejected quote.",
      "Reject",
      () => reject.mutateAsync(),
      "Quote rejected",
    )

  const actionGroups = [
    {
      actions: canEditQuote(quote.status)
        ? [{ icon: <PaperPlane />, label: "Send to buyer", onClick: sendQuote }]
        : [],
    },
    {
      actions: canRejectQuote(quote.status)
        ? [{ icon: <XCircle />, label: "Reject", onClick: rejectQuote }]
        : [],
    },
  ].filter((group) => group.actions.length > 0)

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-x-3">
          <Heading>Quote #{quote.draft_order.display_id}</Heading>
          <QuoteStatusBadge status={quote.status} />
        </div>
        {actionGroups.length > 0 && <ActionMenu groups={actionGroups} />}
      </div>
      {quote.status === "accepted" && (
        <div className="flex items-center justify-between px-6 py-4">
          <Text size="small">
            The buyer accepted this quote.
          </Text>
          <Button size="small" variant="secondary" asChild>
            <Link to={`/orders/${quote.draft_order_id}`}>View order</Link>
          </Button>
        </div>
      )}
      <SectionRow
        title="Requested"
        value={formatDateAndTime(quote.created_at)}
      />
      <SectionRow
        title="Expires"
        value={quote.expires_at ? formatDateAndTime(quote.expires_at) : "-"}
      />
      {quote.accepted_at && (
        <SectionRow
          title="Accepted"
          value={formatDateAndTime(quote.accepted_at)}
        />
      )}
    </Container>
  )
}
