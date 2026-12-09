export const companyEmployeeKeys = {
  all: ["company-employees"] as const,
  company: (companyId: string) => [...companyEmployeeKeys.all, companyId] as const,
  list: (companyId: string, includeRemoved: boolean) =>
    [...companyEmployeeKeys.company(companyId), { includeRemoved }] as const,
  customerSearch: (q: string) => ["company-employees", "customer-search", q] as const,
}
