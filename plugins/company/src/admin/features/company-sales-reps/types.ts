import type { AdminApiComponents, AdminApiOperations } from "@waylo-commerce/types"

export type SalesRep = AdminApiComponents["schemas"]["SalesRepAssignment"]
export type CompanyDraftOrder = AdminApiComponents["schemas"]["CompanyDraftOrder"]
export type CreateCompanyDraftOrder =
  AdminApiComponents["schemas"]["AdminCreateCompanyDraftOrder"]
export type ListSalesRepsResponse =
  AdminApiOperations["adminListCompanySalesReps"]["responses"]["200"]["content"]["application/json"]
