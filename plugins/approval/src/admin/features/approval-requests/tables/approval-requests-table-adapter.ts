import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { isApprovalStatus } from "../labels"
import { useApprovalRequests } from "../queries"
import type { ApprovalRequest, ListApprovalRequestsQuery } from "../types"
import { createApprovalRequestColumns } from "./columns"
import { approvalRequestFilters } from "./filters"

/** Matches `src/api/admin/views/approval-requests/columns`. */
const APPROVAL_REQUEST_VIEW_ENTITY = "approval-requests"

// The list route takes `status` as repeated keys, not comma-joined, so this
// maps the query itself instead of using `toListParams`.
const toListApprovalRequestsQuery = (
  query: ConfigurableTableQuery,
): ListApprovalRequestsQuery => {
  const status = toStringList(query.status)?.filter(isApprovalStatus)

  return {
    limit: query.limit,
    offset: query.offset,
    order: query.order ?? "-created_at",
    ...(status?.length ? { status } : {}),
  }
}

const useApprovalRequestTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<ApprovalRequest> => {
  const { data, isLoading, isError, error, refetch } = useApprovalRequests(
    toListApprovalRequestsQuery(query),
  )

  return {
    data: data?.approval_requests,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export const approvalRequestsTableAdapter = createTableAdapter<ApprovalRequest>(
  {
    entity: APPROVAL_REQUEST_VIEW_ENTITY,
    entityName: "Approvals",
    filters: approvalRequestFilters,
    getColumns: () => createApprovalRequestColumns(),
    useData: useApprovalRequestTableData,
    getRowHref: (request) => `/approval-requests/${request.id}`,
    // The list route doesn't accept `q`.
    enableSearch: false,
    // The list route allows at most 100 per page.
    maxPageSize: 100,
    emptyState: {
      empty: {
        heading: "No approval requests",
        description: "There are no approval requests to display.",
      },
    },
  },
)
