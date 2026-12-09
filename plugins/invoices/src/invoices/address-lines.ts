export type InvoiceAddress = {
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

const regionNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" })

function countryName(code: string): string {
  const upper = code.trim().toUpperCase()
  try {
    return regionNames.of(upper) ?? upper
  } catch {
    return upper
  }
}

// Same lines as `formatAddressLines` in @waylo-commerce/utils, which is ESM and can't be
// required from server code.
export function addressLines(address: InvoiceAddress): string[] {
  const join = (parts: (string | null | undefined)[], separator: string) => parts.filter(Boolean).join(separator)

  return [
    join([address.first_name, address.last_name], " "),
    address.company,
    join([address.address_1, address.address_2], ", "),
    join([address.city, address.province, address.postal_code], ", "),
    address.country_code ? countryName(address.country_code) : null,
  ].filter((line): line is string => Boolean(line))
}
