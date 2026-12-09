export const resolveCountryCode = ({
  pathname,
  ipCountryCode,
  countryCodes,
  defaultCountryCode,
}: {
  pathname: string
  ipCountryCode?: string | null
  countryCodes: Set<string>
  defaultCountryCode: string
}): string | undefined => {
  const urlCountryCode = pathname.split("/")[1]?.toLowerCase()
  const ipCountry = ipCountryCode?.toLowerCase()

  if (urlCountryCode && countryCodes.has(urlCountryCode)) {
    return urlCountryCode
  }

  if (ipCountry && countryCodes.has(ipCountry)) {
    return ipCountry
  }

  if (countryCodes.has(defaultCountryCode)) {
    return defaultCountryCode
  }

  return countryCodes.values().next().value
}

export const regionRedirect = ({
  url,
  countryCode,
  hasCartCookie,
}: {
  url: URL
  countryCode: string | undefined
  hasCartCookie: boolean
}): { location: string; cartId?: string } | null => {
  const cartId = url.searchParams.get("cart_id")
  const checkoutStep = url.searchParams.get("step")

  const urlHasCountryCode =
    !!countryCode && url.pathname.split("/")[1].includes(countryCode)

  if (urlHasCountryCode && (!cartId || hasCartCookie)) {
    return null
  }

  if (url.pathname.includes(".")) {
    return null
  }

  let location = url.href

  if (!urlHasCountryCode && countryCode) {
    const redirectPath = url.pathname === "/" ? "" : url.pathname
    location = `${url.origin}/${countryCode}${redirectPath}${url.search}`
  }

  if (cartId && !checkoutStep) {
    return { location: `${location}&step=address`, cartId }
  }

  if (location === url.href) {
    return null
  }

  return { location }
}
