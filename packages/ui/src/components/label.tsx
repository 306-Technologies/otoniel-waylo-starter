import * as LabelPrimitive from "@radix-ui/react-label"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { cn } from "../lib/utils.js"

const labelVariants = cva("font-sans leading-5", {
  variants: {
    size: {
      xsmall: "text-xs",
      small: "text-ui",
      base: "text-sm",
      large: "text-base",
    },
    weight: { regular: "font-normal", plus: "font-medium" },
  },
  defaultVariants: { size: "base", weight: "regular" },
})

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants>
>(({ className, size, weight, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants({ size, weight }), className)}
    {...props}
  />
))
Label.displayName = "Label"

export { Label, labelVariants }
