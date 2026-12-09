import { cn } from "@waylo-commerce/ui/lib/utils"
import type { ReactNode } from "react"

// Buttons shared by the account cards (Figma "Account page · Workshop").
const BUTTON_BASE =
  "flex items-center justify-center gap-1.5 rounded-xl text-ui font-semibold outline-none transition focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50"
/** Small outlined button in a card ("Edit", "Add phone"). */
export const SMALL_BUTTON = cn(
  BUTTON_BASE,
  "border border-input bg-card px-2.5 py-1 hover:bg-muted"
)
/** Outlined button beside a primary one ("Reject", "Cancel"). */
export const SECONDARY_BUTTON = cn(
  BUTTON_BASE,
  "border border-input bg-card px-3.5 py-2 hover:bg-muted"
)
/** The brand action in a card ("Approve order", "Save"). */
export const PRIMARY_BUTTON = cn(
  BUTTON_BASE,
  "bg-primary px-3.5 py-2 text-primary-foreground hover:opacity-90"
)
/** The page action in the account header ("New address", "Invite employee"). */
export const HEADER_BUTTON = cn(
  BUTTON_BASE,
  "bg-foreground px-3.5 py-2 text-background hover:opacity-90"
)

/** The page's main column and side column, as on the quote and order detail pages. */
export const AccountColumns = ({
  main,
  side,
}: {
  main: ReactNode
  side?: ReactNode
}) => (
  <div className="grid items-start gap-4 xlarge:grid-cols-cart">
    <div className="flex min-w-0 flex-col gap-4">{main}</div>
    {side && <div className="flex flex-col gap-4">{side}</div>}
  </div>
)

/** A titled account card: title, a mono count beside it, and an action at the right. */
export const AccountCard = ({
  title,
  aside,
  action,
  children,
  className,
  testId,
  id,
}: {
  title: ReactNode
  /** Mono text after the title, such as "4 people". */
  aside?: ReactNode
  action?: ReactNode
  children: ReactNode
  className?: string
  testId?: string
  id?: string
}) => (
  <section
    id={id}
    className={cn(
      "flex scroll-mt-24 flex-col gap-3 rounded-3xl bg-card p-5 text-card-foreground",
      className
    )}
    data-testid={testId}
  >
    <div className="flex min-h-7 items-center gap-2">
      <h2 className="text-lg font-semibold">{title}</h2>
      {aside !== undefined && (
        <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
          {aside}
        </span>
      )}
      {action && <div className="ml-auto flex items-center">{action}</div>}
    </div>
    {children}
  </section>
)

/** Two labelled values side by side, divided from the next row. */
export const FieldRow = ({ children }: { children: ReactNode }) => (
  <div className="grid gap-x-6 gap-y-3 border-b border-border pb-3 pt-1 last:border-0 small:grid-cols-2">
    {children}
  </div>
)

/** A label over its value ("Company name" / "Northwind Builders"). */
export const Field = ({
  label,
  children,
  muted,
}: {
  label: string
  children: ReactNode
  /** For a missing value ("Not added"). */
  muted?: boolean
}) => (
  <div className="flex min-w-0 flex-col gap-1">
    <span className="text-xs text-muted-foreground">{label}</span>
    <div
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-2.5 break-words font-medium",
        muted && "text-muted-foreground"
      )}
    >
      {children}
    </div>
  </div>
)

/** A label at the left, its value at the right ("Payment" … "Invoice · Net 30"). */
export const DetailRow = ({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) => (
  <div className="flex items-baseline justify-between gap-4 text-ui">
    <span className="text-muted-foreground">{label}</span>
    <span className="text-right font-medium">{children}</span>
  </div>
)

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")

/** A round initials badge, then a name and a line under it. */
export const Person = ({
  name,
  detail,
}: {
  name: string
  detail?: ReactNode
}) => (
  <span className="flex min-w-0 items-center gap-2.5">
    <span
      aria-hidden
      className="flex size-8 shrink-0 items-center justify-center rounded-full bg-foreground font-mono text-2xs font-semibold text-background"
    >
      {initials(name)}
    </span>
    <span className="flex min-w-0 flex-col">
      <span className="truncate text-sm font-medium">{name}</span>
      {detail && (
        <span className="truncate text-xs text-muted-foreground">{detail}</span>
      )}
    </span>
  </span>
)

/** A thin brand bar filled to `percent` (0 to 100). */
export const Progress = ({
  percent,
  label,
}: {
  percent: number
  label: string
}) => {
  const value = Math.max(0, Math.min(100, percent))
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className="h-1.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full min-w-1.5 rounded-full bg-primary"
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

/** A rounded tile holding an icon, as in "How approvals work" and the address cards. */
export const IconTile = ({
  children,
  large,
}: {
  children: ReactNode
  large?: boolean
}) => (
  <span
    aria-hidden
    className={cn(
      "flex shrink-0 items-center justify-center rounded-lg bg-muted",
      large ? "size-10 rounded-xl" : "size-8"
    )}
  >
    {children}
  </span>
)
