import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { ArrowRightIcon } from "lucide-react"
import type { ReactNode } from "react"

/** A titled card on the account overview, with an optional link at its top right. */
export const OverviewCard = ({
  title,
  aside,
  link,
  children,
  testId,
}: {
  title: ReactNode
  /** Small text after the title, e.g. "From your last orders". */
  aside?: string
  link?: { href: string; label: string }
  children: ReactNode
  testId?: string
}) => (
  <section
    className="flex flex-col gap-4 rounded-3xl bg-card p-5 text-card-foreground small:p-6"
    data-testid={testId}
  >
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <h2 className="flex items-baseline gap-2.5 text-lg font-semibold">
        {title}
        {aside && (
          <span className="label-mono font-normal text-muted-foreground">
            {aside}
          </span>
        )}
      </h2>
      {link && <CardLink {...link} />}
    </div>
    {children}
  </section>
)

export const CardLink = ({ href, label }: { href: string; label: string }) => (
  <LocalizedClientLink
    href={href}
    className="group inline-flex items-center gap-1.5 rounded text-sm font-semibold outline-none focus-visible:shadow-focus"
  >
    {label}
    <ArrowRightIcon
      aria-hidden
      size={14}
      className="transition-transform duration-200 ease-emphasized group-hover:translate-x-0.5 motion-reduce:transition-none"
    />
  </LocalizedClientLink>
)

