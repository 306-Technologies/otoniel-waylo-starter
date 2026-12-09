export type Person = {
  first_name?: string | null
  last_name?: string | null
  email?: string | null
  phone?: string | null
}

export const DELETED_PERSON = "Deleted customer"

/** Full name, else email, else the fallback (a person that no longer exists). */
export const personName = (
  person: Person | null | undefined,
  fallback = DELETED_PERSON,
) =>
  [person?.first_name, person?.last_name].filter(Boolean).join(" ") ||
  person?.email ||
  fallback

export const personInitials = (person: Person | null | undefined) => {
  const initials = [person?.first_name, person?.last_name]
    .map((part) => part?.trim().charAt(0) ?? "")
    .join("")
  return (initials || person?.email?.charAt(0) || "?").toUpperCase()
}
