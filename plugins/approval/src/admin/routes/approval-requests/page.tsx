import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { CheckCircle } from "@medusajs/icons"
import { ApprovalRequestsTable } from "../../features/approval-requests/components/approval-requests-table"

// Widgets can be added to this page in the `approval_request.list` zone.
const ApprovalRequestsPage = () => (
  <LayoutComposer
    widgetsZonePrefix="approval_request.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <LayoutComposer.Entry id="ApprovalRequestsTable">
          <ApprovalRequestsTable />
        </LayoutComposer.Entry>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "Approvals",
  icon: CheckCircle,
})

export const handle = {
  breadcrumb: () => "Approvals",
}

export default ApprovalRequestsPage
