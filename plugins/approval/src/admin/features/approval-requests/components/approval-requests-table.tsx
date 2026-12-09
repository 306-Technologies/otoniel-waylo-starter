import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { approvalRequestsTableAdapter } from "../tables/approval-requests-table-adapter"

export const ApprovalRequestsTable = () => (
  <ConfigurableDataTable
    adapter={approvalRequestsTableAdapter}
    subHeading="Track carts buyers sent to their company for approval."
  />
)
