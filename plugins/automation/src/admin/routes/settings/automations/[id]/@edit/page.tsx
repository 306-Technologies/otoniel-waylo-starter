import { RouteFocusModal } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { AutomationForm } from "../../../../../features/automations/components/automation-form"
import { useAutomation } from "../../../../../features/automations/queries"

const EditAutomationPage = () => {
  const { id = "" } = useParams()
  const { data, error } = useAutomation(id)

  if (error) {
    throw error
  }

  return (
    <RouteFocusModal prev={`/settings/automations/${id}`}>
      {data && <AutomationForm automation={data.automation} />}
    </RouteFocusModal>
  )
}

export default EditAutomationPage
