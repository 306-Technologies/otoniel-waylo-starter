// Customer group names are unique in Medusa, and companies often share a name
// (branches, franchises). Use the company name, then "Name (2)", "Name (3)"...
export const MAX_GROUP_NAME_SUFFIX = 50

export function customerGroupNameCandidates(name: string): string[] {
  return [
    name,
    ...Array.from(
      { length: MAX_GROUP_NAME_SUFFIX - 1 },
      (_, index) => `${name} (${index + 2})`
    ),
  ]
}

export function pickCustomerGroupName(
  name: string,
  taken: ReadonlySet<string>
): string | null {
  return customerGroupNameCandidates(name).find((c) => !taken.has(c)) ?? null
}
