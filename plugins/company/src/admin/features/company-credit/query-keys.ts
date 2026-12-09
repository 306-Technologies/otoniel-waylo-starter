export const companyCreditKeys = {
  all: ["company-credit"] as const,
  detail: (companyId: string) => [...companyCreditKeys.all, companyId] as const,
  // Under detail, so invalidating a company's credit refreshes its balance.
  balance: (companyId: string) =>
    [...companyCreditKeys.detail(companyId), "balance"] as const,
}
