import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"
import { cn } from "../lib/utils.js"

// Small UI headings (cards, forms, account screens). Marketing headings use the type scale
// in the app's globals.css (`heading-section` and friends).
const headingVariants = cva("font-sans font-medium", {
  variants: {
    level: {
      h1: "text-lg leading-7",
      h2: "text-base leading-6",
      h3: "text-sm leading-5",
    },
  },
  defaultVariants: { level: "h1" },
})

type HeadingProps = React.HTMLAttributes<HTMLHeadingElement> &
  VariantProps<typeof headingVariants>

const Heading = ({ level, className, ...props }: HeadingProps) => {
  const Component = level ?? "h1"
  return (
    <Component
      className={cn(headingVariants({ level }), className)}
      {...props}
    />
  )
}

export { Heading, headingVariants }
