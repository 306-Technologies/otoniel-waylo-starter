// One credit-changing operation per company at a time: checkout's limit
// re-check, settlement syncs and credit currency changes.
export const NET_TERMS_LOCK_TIMEOUT_SECONDS = 10
export const NET_TERMS_LOCK_EXPIRE_SECONDS = 30

export function netTermsLockKey(companyId: string): string {
  return `company-credit:${companyId}`
}
