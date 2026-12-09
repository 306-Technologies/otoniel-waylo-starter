import { usePrompt } from "@waylo-commerce/ui/components/alert-dialog"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { CheckIcon, XIcon } from "lucide-react"
import { decideApprovalRequest } from "@/lib/data/approvals"
import {
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from "@/modules/account/components/account-card"
import type { ApprovalRequest } from "@/types/approval"
import { useState } from "react"

// The backend checks the `approve` permission, the company and the
// self-approval rule; these buttons only send the decision.
const ApprovalCardActions = ({ request }: { request: ApprovalRequest }) => {
  const [deciding, setDeciding] = useState<"approved" | "rejected" | null>(null)
  const dialog = usePrompt()

  const decide = async (decision: "approved" | "rejected") => {
    const confirmed = await dialog({
      title: decision === "approved" ? "Approve this order?" : "Reject this order?",
      description:
        decision === "approved"
          ? "The buyer can place the order as long as the cart doesn't change."
          : "The buyer will need to change the cart or ask again.",
      confirmText: decision === "approved" ? "Approve" : "Reject",
      cancelText: "Cancel",
      variant: decision === "approved" ? "confirmation" : "danger",
    })

    if (!confirmed) {
      return
    }

    setDeciding(decision)
    const result = await decideApprovalRequest(request.id, decision)
    setDeciding(null)

    if (result.error) {
      toast.error(result.error.message)
      return
    }

    const message = {
      approved: "Approved. The buyer can place the order.",
      rejected: "Rejected.",
      invalidated:
        "The cart changed since approval was requested, so nothing was decided. The buyer has to ask again.",
      pending: "Your approval was recorded. It still needs more approvals.",
      expired: "This request had expired.",
    }[result.approval_request.status]

    if (
      result.approval_request.status === "invalidated" ||
      result.approval_request.status === "expired"
    ) {
      toast.warning(message)
    } else {
      toast.success(message)
    }
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        className={SECONDARY_BUTTON}
        onClick={() => decide("rejected")}
        disabled={deciding !== null}
        data-testid="reject-approval-button"
      >
        <XIcon aria-hidden size={14} />
        {deciding === "rejected" ? "Rejecting…" : "Reject"}
      </button>
      <button
        type="button"
        className={PRIMARY_BUTTON}
        onClick={() => decide("approved")}
        disabled={deciding !== null}
        data-testid="approve-approval-button"
      >
        <CheckIcon aria-hidden size={14} />
        {deciding === "approved" ? "Approving…" : "Approve order"}
      </button>
    </div>
  )
}

export default ApprovalCardActions
