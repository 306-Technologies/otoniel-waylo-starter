import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import * as React from "react"
import { cn } from "../lib/utils.js"

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root
    ref={ref}
    className={cn("grid gap-2", className)}
    {...props}
  />
))
RadioGroup.displayName = "RadioGroup"

/**
 * A radio option. Without children it is the round control; with children it is an unstyled
 * clickable row (`asChild`-free), so a whole card can be the option. Style rows with
 * `data-[state=checked]:`.
 */
const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, children, ...props }, ref) =>
  children ? (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn("outline-none focus-visible:shadow-focus", className)}
      {...props}
    >
      {children}
    </RadioGroupPrimitive.Item>
  ) : (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "group flex size-5 shrink-0 items-center justify-center rounded-full outline-none",
        className,
      )}
      {...props}
    >
      <span className="flex size-3.5 items-center justify-center rounded-full bg-card shadow-outline transition group-hover:group-enabled:group-data-[state=unchecked]:bg-muted group-focus-visible:shadow-ring-focus group-disabled:cursor-not-allowed group-disabled:opacity-50 group-data-[state=checked]:bg-primary group-data-[state=checked]:shadow-ring">
        <RadioGroupPrimitive.Indicator className="size-1.5 rounded-full bg-primary-foreground" />
      </span>
    </RadioGroupPrimitive.Item>
  ),
)
RadioGroupItem.displayName = "RadioGroupItem"

/** The round control on its own, for a row that is already a `RadioGroupItem`. */
const RadioIndicator = ({
  checked,
  className,
}: {
  checked: boolean
  className?: string
}) => (
  <span
    aria-hidden
    className={cn(
      "flex size-3.5 shrink-0 items-center justify-center rounded-full shadow-outline transition",
      checked ? "bg-primary shadow-ring" : "bg-card",
      className,
    )}
  >
    {checked && (
      <span className="size-1.5 rounded-full bg-primary-foreground" />
    )}
  </span>
)

export { RadioGroup, RadioGroupItem, RadioIndicator }
