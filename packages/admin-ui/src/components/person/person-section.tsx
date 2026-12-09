import { Container, Copy, Heading, Text } from "@medusajs/ui"
import type { ReactNode } from "react"
import { Link } from "react-router-dom"
import { SectionRow } from "../section-row"
import type { Person } from "./person"
import { PersonCell } from "./person-cell"

export type PersonSectionProps = {
  /** Section heading: "Buyer", "Requested by", "Sales rep". */
  title: string
  person: Person | null | undefined
  /** Links the name, for example to `/customers/:id`. */
  to?: string
  /** Shown under the name. `name` defaults to "View company". */
  company?: { to: string; name?: string | null } | null
  fallback?: string
  /** Usually an `ActionMenu`. */
  actions?: ReactNode
  /** Extra `SectionRow`s under the person. */
  children?: ReactNode
}

const CopyValue = ({ value }: { value: string }) => (
  <div className="flex min-w-0 items-center gap-x-2">
    <Text size="small" leading="compact" className="truncate text-ui-fg-subtle">
      {value}
    </Text>
    <Copy content={value} className="text-ui-fg-muted" />
  </div>
)

/** Detail-page section for one person: avatar, name, company and contact details. */
export const PersonSection = ({
  title,
  person,
  to,
  company,
  fallback,
  actions,
  children,
}: PersonSectionProps) => (
  <Container className="divide-y p-0">
    <div className="flex items-center justify-between px-6 py-4">
      <Heading level="h2">{title}</Heading>
      {actions}
    </div>
    <div className="px-6 py-4">
      <PersonCell
        person={person}
        to={to}
        fallback={fallback}
        size="base"
        subtitle={
          company ? (
            <Link to={company.to} className="hover:text-ui-fg-base">
              {company.name || "View company"}
            </Link>
          ) : undefined
        }
      />
    </div>
    {person?.email && (
      <SectionRow title="Email" value={<CopyValue value={person.email} />} />
    )}
    {person?.phone && (
      <SectionRow title="Phone" value={<CopyValue value={person.phone} />} />
    )}
    {children}
  </Container>
)
