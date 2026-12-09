export const companyAddressKeys = {
  all: ["company-addresses"] as const,
  list: (companyId: string) => [...companyAddressKeys.all, companyId] as const,
}
