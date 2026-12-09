import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { cn } from "../lib/utils.js"

// Body text. `compact` leading is for single lines (labels, table cells); `normal` for prose.
const textVariants = cva("", {
  variants: {
    size: {
      xsmall: "text-xs",
      small: "text-ui",
      base: "text-sm",
      large: "text-base",
      xlarge: "text-lg",
    },
    weight: { regular: "font-normal", plus: "font-medium" },
    family: { sans: "font-sans", mono: "font-mono" },
    leading: { normal: "leading-relaxed", compact: "leading-5" },
  },
  defaultVariants: {
    size: "base",
    weight: "regular",
    family: "sans",
    leading: "normal",
  },
})

type TextProps = React.HTMLAttributes<HTMLElement> &
  VariantProps<typeof textVariants> & {
    as?: "p" | "span" | "div" | "label" | "dt" | "dd" | "li"
    asChild?: boolean
  }

const Text = React.forwardRef<HTMLElement, TextProps>(
  (
    { className, as = "p", asChild, size, weight, family, leading, ...props },
    ref,
  ) => {
    // One element type for all `as` values, so the ref type stays simple.
    const Component: React.ElementType = asChild ? Slot : as
    return (
      <Component
        ref={ref}
        className={cn(
          textVariants({ size, weight, family, leading }),
          className,
        )}
        {...props}
      />
    )
  },
)
Text.displayName = "Text"

export { Text, textVariants }
