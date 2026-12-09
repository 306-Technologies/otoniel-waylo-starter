export const taxRuleKeys = {
  all: ["tax-rules"] as const,
  list: (taxRegionId: string) => [...taxRuleKeys.all, "list", taxRegionId] as const,
  detail: (id: string) => [...taxRuleKeys.all, "detail", id] as const,
  targets: (kind: string) => ["tax-rule-targets", kind] as const,
  region: (id: string) => ["tax-rule-region", id] as const,
}
