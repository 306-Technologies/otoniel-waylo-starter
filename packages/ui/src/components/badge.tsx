import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { cn } from "../lib/utils.js"

// Status colours come from the theme tokens. Blue and purple both use the brand accent.
const badgeVariants = cva(
  "box-border inline-flex items-center gap-x-0.5 border font-medium leading-5",
  {
    variants: {
      color: {
        grey: "border-border bg-muted text-muted-foreground",
        green: "border-success/20 bg-success/10 text-success",
        red: "border-destructive/20 bg-destructive/10 text-destructive",
        orange: "border-warning/20 bg-warning/10 text-warning",
        blue: "border-accent-foreground/20 bg-accent text-accent-foreground",
        purple: "border-accent-foreground/20 bg-accent text-accent-foreground",
      },
      size: {
        "2xsmall": "h-5 text-xs",
        xsmall: "h-6 py-px text-xs",
        small: "h-7 py-0.5 text-xs",
        base: "h-8 py-1 text-ui",
        large: "h-10 py-2 text-sm",
      },
      rounded: { base: "rounded", full: "rounded-full" },
    },
    compoundVariants: [
      { size: "2xsmall", rounded: "full", className: "px-1.5" },
      { size: "2xsmall", rounded: "base", className: "px-1" },
      { size: "xsmall", rounded: "full", className: "px-2" },
      { size: "xsmall", rounded: "base", className: "px-1.5" },
      { size: "small", rounded: "full", className: "px-2.5" },
      { size: "small", rounded: "base", className: "px-2" },
      { size: "base", rounded: "full", className: "px-3" },
      { size: "base", rounded: "base", className: "px-2.5" },
      { size: "large", rounded: "full", className: "px-3.5" },
      { size: "large", rounded: "base", className: "px-3" },
    ],
    defaultVariants: { color: "grey", size: "base", rounded: "base" },
  },
)

type BadgeProps = Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> &
  VariantProps<typeof badgeVariants>

const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, color, size, rounded, ...props }, ref) => (
    <span
      ref={ref}
      className={cn(badgeVariants({ color, size, rounded }), className)}
      {...props}
    />
  ),
)
Badge.displayName = "Badge"

// The storefront's status pill (Figma "Account page · Workshop"): a tinted fill with mono
// uppercase text, no border. Orange is the brand tint; blue and purple share it.
const STATUS_TONE = {
  grey: "bg-muted text-muted-foreground",
  green: "bg-success/10 text-success",
  red: "bg-destructive/10 text-destructive",
  orange: "bg-accent text-accent-foreground",
  blue: "bg-accent text-accent-foreground",
  purple: "bg-accent text-accent-foreground",
} as const

type StatusBadgeColor = keyof typeof STATUS_TONE

/** A short status label (order, quote, approval, role) as a tinted pill. */
const StatusBadge = ({
  color = "grey",
  className,
  ...props
}: Omit<React.HTMLAttributes<HTMLSpanElement>, "color"> & {
  color?: StatusBadgeColor
}) => (
  <span
    className={cn(
      "inline-flex w-fit select-none items-center whitespace-nowrap rounded-lg px-1.5 py-0.5 font-mono text-2xs font-medium uppercase tracking-wider",
      STATUS_TONE[color],
      className,
    )}
    {...props}
  />
)

export { Badge, badgeVariants, StatusBadge }
export type { StatusBadgeColor }
