import { LayoutComposer } from "@medusajs/dashboard/components"
import { Container, Text } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import type { LoaderFunctionArgs } from "react-router-dom"
import { approvalRequestsApi } from "../../../features/approval-requests/api"
import { ApprovalGeneralSection } from "../../../features/approval-requests/components/approval-general-section"
import { ApprovalDecisionsSection } from "../../../features/approval-requests/components/approval-decisions-section"
import { ApprovalRequesterSection } from "../../../features/approval-requests/components/approval-requester-section"
import { ApprovalSummarySection } from "../../../features/approval-requests/components/approval-summary-section"
import { personName } from "../../../features/approval-requests/labels"
import { useApprovalRequest } from "../../../features/approval-requests/queries"
import type { ApprovalRequestResponse } from "../../../features/approval-requests/types"

export const loader = async ({
  params,
}: LoaderFunctionArgs): Promise<ApprovalRequestResponse> => {
  if (!params.id) {
    throw new Error("Approval request ID is missing")
  }

  return approvalRequestsApi.retrieve(params.id)
}

export const handle = {
  breadcrumb: ({ data }: { data?: ApprovalRequestResponse }) =>
    data ? personName(data.approval_request.requested_by) : undefined,
}

const ApprovalRequestPage = () => {
  const { id = "" } = useParams()
  const { data, isLoading, isError } = useApprovalRequest(id)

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
          Couldn't load approval request.
        </Text>
      </Container>
    )
  }

  const request = data.approval_request

  return (
    <LayoutComposer
      widgetsZonePrefix="approval_request.details"
      preferredLayoutId="core:two-column"
      data={request}
      sections={{
        main: (
          <>
            <LayoutComposer.Entry id="ApprovalRequestGeneralSection">
              <ApprovalGeneralSection request={request} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="ApprovalRequestSummarySection">
              <ApprovalSummarySection request={request} />
            </LayoutComposer.Entry>
            <LayoutComposer.Entry id="ApprovalRequestDecisionsSection">
              <ApprovalDecisionsSection request={request} />
            </LayoutComposer.Entry>
          </>
        ),
        side: (
          <LayoutComposer.Entry id="ApprovalRequestRequesterSection">
            <ApprovalRequesterSection request={request} />
          </LayoutComposer.Entry>
        ),
      }}
    />
  )
}

export default ApprovalRequestPage
