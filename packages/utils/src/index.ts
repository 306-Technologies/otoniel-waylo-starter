const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
})

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
})

/** Formats in the runtime's local timezone; invalid dates throw RangeError. */
export function formatDateAndTime(
  value: Date | string | number,
  includeDate = true
): string {
  const date = value instanceof Date ? value : new Date(value)
  const time = timeFormatter.format(date).toLowerCase().replace(/\s+/g, " ")

  return includeDate ? `${dateFormatter.format(date)} at ${time}` : time
}

export type AddressLike = {
  first_name?: string | null
  last_name?: string | null
  company?: string | null
  address_1?: string | null
  address_2?: string | null
  city?: string | null
  province?: string | null
  postal_code?: string | null
  country_code?: string | null
}

const regionNames = new Intl.DisplayNames(["en"], {
  type: "region",
  fallback: "none",
})

function countryName(code: string): string {
  const upper = code.trim().toUpperCase()
  try {
    return regionNames.of(upper) ?? upper
  } catch {
    // Not a valid region code: show it as entered.
    return upper
  }
}

/** An address as display lines, skipping empty parts. */
export function formatAddressLines(address: AddressLike): string[] {
  const join = (parts: (string | null | undefined)[], separator: string) =>
    parts.filter(Boolean).join(separator)

  return [
    join([address.first_name, address.last_name], " "),
    address.company,
    join([address.address_1, address.address_2], ", "),
    join([address.city, address.province, address.postal_code], ", "),
    address.country_code ? countryName(address.country_code) : null,
  ].filter((line): line is string => Boolean(line))
}
