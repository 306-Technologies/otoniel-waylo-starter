import { clx, Heading, Text } from "@medusajs/ui"
import type { ReactNode } from "react"

export type FormSectionProps = {
  title: string
  description?: string
  children: ReactNode
  className?: string
}

/** A titled group of form fields. Use several to break a long form into readable parts. */
export const FormSection = ({ title, description, children, className }: FormSectionProps) => (
  <section className={clx("flex flex-col gap-y-4", className)}>
    <div className="flex flex-col gap-y-1">
      <Heading level="h2">{title}</Heading>
      {description && (
        <Text size="small" className="text-ui-fg-subtle">
          {description}
        </Text>
      )}
    </div>
    {children}
  </section>
)
