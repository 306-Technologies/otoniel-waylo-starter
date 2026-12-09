import { RouteFocusModal } from "@medusajs/dashboard/components"
import { AutomationForm } from "../../../../features/automations/components/automation-form"

const CreateAutomationPage = () => (
  <RouteFocusModal prev="/settings/automations">
    <AutomationForm />
  </RouteFocusModal>
)

export default CreateAutomationPage
