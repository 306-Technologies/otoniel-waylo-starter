export const companySalesRepKeys = {
  all: ["company-sales-reps"] as const,
  list: (companyId: string) => [...companySalesRepKeys.all, companyId] as const,
  me: ["company-sales-reps", "me"] as const,
  regions: ["company-sales-reps", "regions"] as const,
  userSearch: (q: string) => ["company-sales-reps", "user-search", q] as const,
}
