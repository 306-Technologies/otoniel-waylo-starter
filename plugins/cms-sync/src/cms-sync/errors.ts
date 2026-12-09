import { MedusaError } from "@medusajs/framework/utils"
import { CmsError } from "./client"

export type OnUnexpected = (error: Error) => void

// Text for `last_error`, which every admin can read. CmsError messages are built by the client
// from fixed text, ids and Payload's own errors. Anything else (a Query or database error) can
// quote stored values, so it is stored as its name only and the full error goes to the log.
export const storedMessage = (
  error: unknown,
  onUnexpected?: OnUnexpected,
): string => {
  if (error instanceof CmsError) return error.message
  const unexpected = error instanceof Error ? error : new Error(String(error))
  onUnexpected?.(unexpected)
  return `Unexpected error (${unexpected.name}). See the server log.`
}

// Medusa's DB error mapper turns Postgres 23505 into INVALID_DATA "... already exists.", or
// rethrows the raw error when it can't read the constraint.
export const isUniqueViolation = (error: unknown) =>
  (error instanceof MedusaError &&
    error.type === MedusaError.Types.INVALID_DATA &&
    error.message.endsWith("already exists.")) ||
  (typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505")
