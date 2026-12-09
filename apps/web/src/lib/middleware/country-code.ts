import { regionRedirect, resolveCountryCode } from "@/lib/util/country-code"
import { HttpTypes } from "@medusajs/types"
import { createMiddleware } from "@tanstack/react-start"

const DEFAULT_REGION = import.meta.env.NEXT_PUBLIC_DEFAULT_REGION || "dk"

const regionCache = {
  countryCodes: new Set<string>(),
  updatedAt: 0,
}

const getCountryCodes = async () => {
  if (
    regionCache.countryCodes.size &&
    regionCache.updatedAt > Date.now() - 3600 * 1000
  ) {
    return regionCache.countryCodes
  }

  const response = await fetch(
    `${import.meta.env.NEXT_PUBLIC_MEDUSA_BACKEND_URL}/store/regions`,
    {
      headers: {
        "x-publishable-api-key":
          import.meta.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY ?? "",
      },
    }
  )
  const json: { regions?: HttpTypes.StoreRegion[]; message?: string } =
    await response.json()

  if (!response.ok) {
    throw new Error(json.message)
  }

  if (!json.regions?.length) {
    throw new Error(
      "No regions found. Please set up regions in your Medusa Admin."
    )
  }

  const countryCodes = new Set<string>()
  json.regions.forEach((region) => {
    region.countries?.forEach((c) => {
      countryCodes.add(c.iso_2 ?? "")
    })
  })

  regionCache.countryCodes = countryCodes
  regionCache.updatedAt = Date.now()

  return countryCodes
}

// Puts the country code in every storefront URL and stores a cart handed over
// in `?cart_id=`.
export const countryCodeMiddleware = createMiddleware().server(
  async ({ request, handlerType, next }) => {
    if (handlerType !== "router" || request.method !== "GET") {
      return next()
    }

    const url = new URL(request.url)
    // Live preview routes have no country code ("preview" is a reserved slug).
    if (url.pathname === "/preview" || url.pathname.startsWith("/preview/")) {
      return next()
    }
    let countryCode: string | undefined

    try {
      countryCode = resolveCountryCode({
        pathname: url.pathname,
        ipCountryCode:
          request.headers.get("x-vercel-ip-country") ||
          request.headers.get("cf-ipcountry"),
        countryCodes: await getCountryCodes(),
        defaultCountryCode: DEFAULT_REGION,
      })
    } catch (error) {
      if (process.env.NODE_ENV === "development") {
        console.error(
          "Error getting the country code. Did you set up regions in your Medusa Admin and define a NEXT_PUBLIC_MEDUSA_BACKEND_URL environment variable?"
        )
      }
    }

    const redirect = regionRedirect({
      url,
      countryCode,
      hasCartCookie: /(?:^|;\s*)_medusa_cart_id=/.test(
        request.headers.get("cookie") ?? ""
      ),
    })

    if (!redirect) {
      return next()
    }

    const headers = new Headers({ Location: redirect.location })

    if (redirect.cartId) {
      headers.append(
        "Set-Cookie",
        `_medusa_cart_id=${encodeURIComponent(
          redirect.cartId
        )}; Max-Age=86400; Path=/`
      )
    }

    return new Response(null, { status: 307, headers })
  }
)
