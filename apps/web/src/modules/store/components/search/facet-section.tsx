import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@waylo-commerce/ui/components/accordion"
import type { PropsWithChildren } from "react"

/**
 * One filter group (Figma "Shop page · Filters"): a mono label with a chevron, and its
 * controls. Each group opens and closes on its own, so groups that only appear once results
 * arrive (one per product option) still start open.
 */
const FacetSection = ({
  value,
  title,
  defaultOpen = false,
  children,
}: PropsWithChildren<{
  value: string
  title: string
  defaultOpen?: boolean
}>) => (
  <Accordion
    type="single"
    collapsible
    defaultValue={defaultOpen ? value : undefined}
    className="border-t border-border py-4"
  >
    <AccordionItem value={value}>
      <AccordionTrigger className="font-mono text-2xs font-medium uppercase tracking-widest text-foreground">
        {title}
      </AccordionTrigger>
      <AccordionContent className="flex flex-col gap-3 pt-3">
        {children}
      </AccordionContent>
    </AccordionItem>
  </Accordion>
)

/** A filter group's "nothing to pick" line. */
export const FacetEmpty = ({ children }: PropsWithChildren) => (
  <p className="text-xs text-muted-foreground">{children}</p>
)

export default FacetSection
