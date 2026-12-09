import { NoRecords } from "@medusajs/dashboard/components"
import { Badge, Container, Heading, Text } from "@medusajs/ui"
import { PersonCell } from "@waylo-commerce/admin-ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import type { ApprovalRequest } from "../types"

export const ApprovalDecisionsSection = ({
  request,
}: {
  request: ApprovalRequest
}) => (
  <Container className="divide-y p-0">
    <div className="px-6 py-4">
      <Heading level="h2">Decisions</Heading>
    </div>
    {request.decisions.length === 0 ? (
      <NoRecords
        title="No decisions"
        message="There are no decisions to display."
      />
    ) : (
      request.decisions.map((decision) => (
        <div key={decision.id} className="flex flex-col gap-y-1 px-6 py-4">
          <div className="flex items-center gap-x-2">
            <PersonCell person={decision.approver} />
            <Badge
              size="2xsmall"
              color={decision.decision === "approved" ? "green" : "red"}
            >
              {decision.decision === "approved" ? "Approved" : "Rejected"}
            </Badge>
            <Text size="small" className="text-ui-fg-subtle">
              {formatDateAndTime(decision.created_at)}
            </Text>
          </div>
          {decision.note && (
            <Text size="small" className="text-ui-fg-subtle">
              {decision.note}
            </Text>
          )}
        </div>
      ))
    )}
  </Container>
)
