import * as AccordionPrimitive from "@radix-ui/react-accordion"
import { ChevronDown } from "lucide-react"
import * as React from "react"
import { cn } from "../lib/utils.js"

const Accordion = AccordionPrimitive.Root

const AccordionItem = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item
    ref={ref}
    className={cn("group", className)}
    {...props}
  />
))
AccordionItem.displayName = "AccordionItem"

/**
 * The question row. `indicator` replaces the chevron; style its open state with
 * `group-data-[state=open]:` (the item is the group).
 */
const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger> & {
    indicator?: React.ReactNode
  }
>(({ className, children, indicator, ...props }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        "flex flex-1 cursor-pointer items-center justify-between gap-4 rounded-sm text-left text-base font-medium outline-none focus-visible:shadow-focus",
        className,
      )}
      {...props}
    >
      {children}
      {indicator ?? (
        <ChevronDown
          aria-hidden
          size={18}
          className="shrink-0 text-muted-foreground transition-transform duration-300 ease-emphasized group-data-[state=open]:rotate-180 motion-reduce:transition-none"
        />
      )}
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
))
AccordionTrigger.displayName = "AccordionTrigger"

/**
 * The answer. Height and opacity animate together; spacing goes on `className`, which sits
 * inside the clipped wrapper so the height animation doesn't jump by the padding.
 */
const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content
    ref={ref}
    className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down motion-reduce:animate-none"
    {...props}
  >
    <div className={className}>{children}</div>
  </AccordionPrimitive.Content>
))
AccordionContent.displayName = "AccordionContent"

export { Accordion, AccordionContent, AccordionItem, AccordionTrigger }
