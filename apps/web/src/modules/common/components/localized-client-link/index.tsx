import { parseSearch } from "@/lib/util/search-params"
import { Link, useParams } from "@tanstack/react-router"
import React from "react"

/**
 * Use this component to create a `<Link />` that persists the current country code in the url,
 * without having to explicitly pass it as a prop.
 */
const LocalizedClientLink = ({
  children,
  href,
  passHref: _passHref,
  ...props
}: Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  children?: React.ReactNode
  href: string
  passHref?: true
  "data-testid"?: string
}) => {
  const { countryCode = "" } = useParams({ strict: false })
  const url = new URL(href, "http://localhost")

  return (
    <Link
      to="/$countryCode/$"
      params={{ countryCode, _splat: url.pathname.slice(1) }}
      search={parseSearch(url.search)}
      hash={url.hash.slice(1) || undefined}
      {...props}
    >
      {children}
    </Link>
  )
}

export default LocalizedClientLink
