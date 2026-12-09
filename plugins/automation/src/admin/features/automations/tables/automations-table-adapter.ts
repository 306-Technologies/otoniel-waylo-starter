import {
  createTableAdapter,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { useMemo } from "react"
import { eventLabel } from "../labels"
import { useAutomationEvents, useAutomations } from "../queries"
import {
  createAutomationColumns,
  type AutomationRow,
} from "./automation-columns"

/** Matches `src/api/admin/views/automations/columns`. */
const AUTOMATION_VIEW_ENTITY = "automations"

// `GET /admin/automations` takes pagination and `order` only: no `q`, no filters.
const useAutomationTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<AutomationRow> => {
  const { data, isLoading, isError, error, refetch } = useAutomations({
    limit: query.limit,
    offset: query.offset,
    ...(query.order ? { order: query.order } : {}),
  })
  const { data: catalog } = useAutomationEvents()

  const rows = useMemo(
    () =>
      data?.automations.map((automation) => ({
        ...automation,
        event_label: eventLabel(catalog?.events, automation.event),
      })),
    [data, catalog],
  )

  return {
    data: rows,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export const automationsTableAdapter = createTableAdapter<AutomationRow>({
  entity: AUTOMATION_VIEW_ENTITY,
  entityName: "Automations",
  enableSearch: false,
  getColumns: () => createAutomationColumns(),
  useData: useAutomationTableData,
  getRowHref: (automation) => `/settings/automations/${automation.id}`,
  emptyState: {
    empty: {
      heading: "No automations",
      description: "There are no automations to display.",
    },
  },
})
