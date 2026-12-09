import * as React from "react"
import { cn } from "../lib/utils.js"

/** A bordered panel on the card surface. */
const Card = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      "w-full rounded-lg bg-card px-6 py-4 text-card-foreground shadow-card",
      className,
    )}
    {...props}
  />
))
Card.displayName = "Card"

export { Card }
