import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { useCompanies } from "../queries"
import type { AdminCompany, CompanyStatus, ListCompaniesQuery } from "../types"
import { createCompanyColumns } from "./columns"
import { companyFilters } from "./filters"

/** Matches `src/api/admin/views/companies/columns`. */
const COMPANY_VIEW_ENTITY = "companies"

const STATUSES: CompanyStatus[] = ["active", "pending", "suspended"]

const isCompanyStatus = (value: string): value is CompanyStatus =>
  STATUSES.some((status) => status === value)

// The list route takes `status` as repeated keys, not comma-joined, so this
// maps the query itself instead of using `toListParams`.
const toListCompaniesQuery = (
  query: ConfigurableTableQuery,
): ListCompaniesQuery => {
  const status = toStringList(query.status)?.filter(isCompanyStatus)

  return {
    limit: query.limit,
    offset: query.offset,
    ...(query.q ? { q: query.q } : {}),
    ...(query.order ? { order: query.order } : {}),
    ...(status?.length ? { status } : {}),
  }
}

const useCompanyTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<AdminCompany> => {
  const { data, isLoading, isError, error, refetch } = useCompanies(
    toListCompaniesQuery(query),
  )

  return {
    data: data?.companies,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export const companiesTableAdapter = createTableAdapter<AdminCompany>({
  entity: COMPANY_VIEW_ENTITY,
  entityName: "Companies",
  filters: companyFilters,
  getColumns: () => createCompanyColumns(),
  useData: useCompanyTableData,
  getRowHref: (company) => `/companies/${company.id}`,
  emptyState: {
    empty: {
      heading: "No companies",
      description: "There are no companies to display.",
    },
    filtered: {
      heading: "No results",
      description: "Try changing the filters or search query.",
    },
  },
})
