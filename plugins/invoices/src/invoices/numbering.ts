import { MedusaError } from "@medusajs/framework/utils"

export const INVOICE_NUMBER_DIGITS = 6

export function formatInvoiceNumber(prefix: string, displayNumber: number): string {
  return `${prefix}${String(displayNumber).padStart(INVOICE_NUMBER_DIGITS, "0")}`
}

export function nextDisplayNumber(highestIssued: number | null, configuredNext: number): number {
  return Math.max(configuredNext, (highestIssued ?? 0) + 1)
}

export function assertNextNumberAvailable(next: number, highestIssued: number | null): void {
  if (highestIssued !== null && next <= highestIssued) {
    throw new MedusaError(
      MedusaError.Types.INVALID_DATA,
      `The next invoice number must be above ${highestIssued}, the highest number issued`
    )
  }
}
