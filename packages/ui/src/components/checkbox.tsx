import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { Check, Minus } from "lucide-react"
import * as React from "react"
import { cn } from "../lib/utils.js"

const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, checked, ...props }, ref) => (
  <CheckboxPrimitive.Root
    ref={ref}
    checked={checked}
    className={cn(
      "group inline-flex size-5 shrink-0 items-center justify-center outline-none",
      className,
    )}
    {...props}
  >
    <span
      className={cn(
        "flex size-4 items-center justify-center rounded-sm bg-card text-primary-foreground shadow-outline transition",
        "group-disabled:cursor-not-allowed group-disabled:opacity-50",
        "group-focus-visible:shadow-ring-focus",
        "group-hover:group-enabled:group-data-[state=unchecked]:bg-muted",
        "group-data-[state=checked]:bg-primary group-data-[state=checked]:shadow-ring",
        "group-data-[state=indeterminate]:bg-primary group-data-[state=indeterminate]:shadow-ring",
      )}
    >
      <CheckboxPrimitive.Indicator>
        {checked === "indeterminate" ? (
          <Minus aria-hidden className="size-3" strokeWidth={3} />
        ) : (
          <Check aria-hidden className="size-3" strokeWidth={3} />
        )}
      </CheckboxPrimitive.Indicator>
    </span>
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = "Checkbox"

export { Checkbox }
