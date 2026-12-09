import { Text } from "@waylo-commerce/ui/components/text"
import ApprovalCard from "@/modules/account/components/approval-card"
import { ApprovalRequest } from "@/types/approval"
const PendingCustomerApprovals = ({
  requests,
}: {
  requests: ApprovalRequest[]
}) => {
  if (requests.length) {
    return (
      <div className="flex flex-col gap-y-2 w-full">
        {requests.map((request) => (
          <ApprovalCard key={request.id} request={request} canDecide={false} />
        ))}
      </div>
    )
  }

  return (
    <div
      className="w-full flex flex-col items-center gap-y-4"
      data-testid="no-approvals-container"
    >
      <Text className="text-base-regular">
        You have no orders waiting for approval.
      </Text>
    </div>
  )
}

export default PendingCustomerApprovals
