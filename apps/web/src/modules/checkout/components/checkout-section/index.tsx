import { cn } from "@waylo-commerce/ui/lib/utils"
import type { ReactNode } from "react"

/** A numbered checkout section (Figma "Checkout page · Workshop", "Section/…"). */
const CheckoutSection = ({
  step,
  title,
  action,
  children,
  disabled,
  testId,
}: {
  step: number
  title: string
  /** A link or button at the right of the title ("Manage addresses"). */
  action?: ReactNode
  children: ReactNode
  /** Greys the section out until an earlier one is done. */
  disabled?: boolean
  testId?: string
}) => (
  <section
    aria-labelledby={`checkout-step-${step}`}
    className={cn(
      "flex flex-col gap-4 rounded-3xl bg-card p-6 text-card-foreground transition-opacity",
      disabled && "pointer-events-none select-none opacity-50"
    )}
    data-testid={testId}
  >
    <div className="flex items-center gap-3">
      <span
        aria-hidden
        className="flex size-7 items-center justify-center rounded-lg bg-muted font-mono text-xs font-medium"
      >
        {step}
      </span>
      <h2 id={`checkout-step-${step}`} className="font-display text-2xl">
        {title}
      </h2>
      {action && <div className="ml-auto text-ui">{action}</div>}
    </div>
    {children}
  </section>
)

/** A selectable option card: radio dot, content, and a selected outline. */
export const OptionCard = ({
  selected,
  disabled,
  onSelect,
  children,
  className,
  testId,
}: {
  selected: boolean
  disabled?: boolean
  onSelect: () => void
  children: ReactNode
  className?: string
  testId?: string
}) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    disabled={disabled}
    onClick={onSelect}
    className={cn(
      "flex rounded-2xl border bg-card p-4 text-left outline-none transition-colors focus-visible:shadow-focus disabled:cursor-not-allowed disabled:opacity-50",
      selected
        ? "border-foreground ring-1 ring-inset ring-foreground"
        : "border-border hover:border-input",
      className
    )}
    data-testid={testId}
  >
    {children}
  </button>
)

/** The radio dot inside an `OptionCard`. */
export const RadioDot = ({ checked }: { checked: boolean }) => (
  <span
    aria-hidden
    className={cn(
      "flex size-4 shrink-0 items-center justify-center rounded-full border",
      checked ? "border-4 border-foreground" : "border-input"
    )}
  />
)

export const LINK =
  "font-medium text-accent-foreground outline-none hover:text-foreground focus-visible:underline"

export default CheckoutSection
