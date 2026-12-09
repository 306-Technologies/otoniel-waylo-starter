import { Avatar, Text, clx } from "@medusajs/ui"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { personInitials, personName, type Person } from "./person"

export type PersonCellProps = {
  person: Person | null | undefined
  /** Links the name, for example to `/customers/:id`. Leave out inside clickable table rows. */
  to?: string
  /** Shows the email under the name. */
  showEmail?: boolean
  /** Line under the name, in place of the email (for example the company). */
  subtitle?: ReactNode
  /** Shown when the person no longer exists. */
  fallback?: string
  size?: "compact" | "base"
  className?: string
}

const linkClass = "text-ui-fg-interactive hover:text-ui-fg-interactive-hover"

/** Avatar, name and optional email. Use it wherever a buyer, approver or staff member is listed. */
export const PersonCell = ({
  person,
  to,
  showEmail = false,
  subtitle,
  fallback,
  size = "compact",
  className,
}: PersonCellProps) => {
  const name = personName(person, fallback)
  const email = showEmail && person?.email !== name ? person?.email : null

  return (
    <div className={clx("flex min-w-0 items-center gap-x-3", className)}>
      <Avatar
        size={size === "base" ? "base" : "2xsmall"}
        fallback={personInitials(person)}
      />
      <div className="flex min-w-0 flex-col">
        <Text size="small" weight="plus" leading="compact" className="truncate">
          {to && person ? (
            <Link to={to} className={linkClass}>
              {name}
            </Link>
          ) : (
            name
          )}
        </Text>
        {subtitle ? (
          <Text
            size="small"
            leading="compact"
            className="truncate text-ui-fg-subtle"
          >
            {subtitle}
          </Text>
        ) : (
          email && (
            <Text
              size="small"
              leading="compact"
              className="truncate text-ui-fg-subtle"
            >
              {email}
            </Text>
          )
        )}
      </div>
    </div>
  )
}
