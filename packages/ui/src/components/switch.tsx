import * as SwitchPrimitive from "@radix-ui/react-switch"
import * as React from "react"
import { cn } from "../lib/utils.js"

/** An on/off toggle: a dark track with the knob on the right when on. */
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Root
    ref={ref}
    className={cn(
      "inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full bg-input p-0.5 outline-none transition-colors duration-200 ease-emphasized",
      "focus-visible:shadow-focus data-[state=checked]:bg-foreground",
      "disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none",
      className,
    )}
    {...props}
  >
    <SwitchPrimitive.Thumb className="block size-4 rounded-full bg-card shadow-sm transition-transform duration-200 ease-emphasized data-[state=checked]:translate-x-4 motion-reduce:transition-none" />
  </SwitchPrimitive.Root>
))
Switch.displayName = "Switch"

export { Switch }
