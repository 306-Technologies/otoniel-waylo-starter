import { ActionMenu } from "@medusajs/dashboard/components"
import { ArrowPath } from "@medusajs/icons"
import { createDataTableColumnHelper } from "@medusajs/ui"
import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
  type TableAdapter,
} from "@waylo-commerce/admin-ui"
import { useMemo } from "react"
import { eventLabel } from "../labels"
import { useAutomationDeliveries, useAutomationEvents } from "../queries"
import type { AutomationDeliveryStatus, ListDeliveriesQuery } from "../types"
import { createDeliveryColumns, type DeliveryRow } from "./delivery-columns"
import { DELIVERY_STATUSES, deliveryFilters } from "./delivery-filters"

/** Matches `src/api/admin/views/automation-deliveries/columns`. */
const DELIVERY_VIEW_ENTITY = "automation-deliveries"

const isDeliveryStatus = (value: string): value is AutomationDeliveryStatus =>
  DELIVERY_STATUSES.some((status) => status === value)

// The deliveries route takes pagination and `status` (repeated keys) only: no
// `q`, and it always lists newest first.
const toListDeliveriesQuery = (
  query: ConfigurableTableQuery,
): ListDeliveriesQuery => {
  const status = toStringList(query.status)?.filter(isDeliveryStatus)

  return {
    limit: query.limit,
    offset: query.offset,
    ...(status?.length ? { status } : {}),
  }
}

const column = createDataTableColumnHelper<DeliveryRow>()

const retryColumn = (onRetry: (delivery: DeliveryRow) => void) =>
  column.display({
    id: "retry",
    cell: ({ row }) =>
      row.original.status === "failed" || row.original.status === "retrying" ? (
        <div className="flex justify-end">
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <ArrowPath />,
                    label: "Retry now",
                    onClick: () => onRetry(row.original),
                  },
                ],
              },
            ]}
          />
        </div>
      ) : null,
  })

/** Deliveries of one automation; build it with `useMemo` per automation id. */
export const createDeliveriesTableAdapter = (
  automationId: string,
  onRetry: (delivery: DeliveryRow) => void,
): TableAdapter<DeliveryRow> => {
  const useDeliveryTableData = (
    _fields: string,
    query: ConfigurableTableQuery,
  ): ConfigurableTableData<DeliveryRow> => {
    const { data, isLoading, isError, error, refetch } =
      useAutomationDeliveries(automationId, toListDeliveriesQuery(query))
    const { data: catalog } = useAutomationEvents()

    const rows = useMemo(
      () =>
        data?.deliveries.map((delivery) => ({
          ...delivery,
          event_label: eventLabel(catalog?.events, delivery.event_name),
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

  return createTableAdapter<DeliveryRow>({
    entity: DELIVERY_VIEW_ENTITY,
    entityName: "Deliveries",
    queryPrefix: "deliveries",
    enableSearch: false,
    filters: deliveryFilters,
    getColumns: () => createDeliveryColumns(),
    extendColumns: (columns) => [...columns, retryColumn(onRetry)],
    useData: useDeliveryTableData,
    emptyState: {
      empty: {
        heading: "No deliveries",
        description: "There are no deliveries to display.",
      },
    },
  })
}
