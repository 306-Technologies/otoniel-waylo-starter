import { SectionRow } from "@medusajs/dashboard/components"
import { Container, Heading } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { eventLabel } from "../labels"
import { useAutomationEvents } from "../queries"
import type { Automation } from "../types"

export const AutomationGeneralSection = ({ automation }: { automation: Automation }) => {
  const { data: catalog } = useAutomationEvents()
  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">Details</Heading>
      </div>
      <SectionRow title="Description" value={automation.description || "-"} />
      <SectionRow title="Event" value={eventLabel(catalog?.events, automation.event)} />
      <SectionRow title="Created" value={formatDateAndTime(automation.created_at)} />
      <SectionRow title="Updated" value={formatDateAndTime(automation.updated_at)} />
    </Container>
  )
}
