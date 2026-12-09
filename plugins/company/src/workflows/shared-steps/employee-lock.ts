// Role changes and removals for one company run one at a time, so two owners
// removing each other can't both pass the last-owner check. The default lock
// provider is in-process; several API instances need the Redis provider.
export const EMPLOYEE_LOCK_TIMEOUT_SECONDS = 5
export const EMPLOYEE_LOCK_TTL_SECONDS = 15

export function employeeLockKey(companyId: string) {
  return `company-employees:${companyId}`
}
