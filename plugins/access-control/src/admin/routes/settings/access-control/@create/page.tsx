import { RouteFocusModal } from "@medusajs/dashboard/components"
import { RoleForm } from "../../../../features/access-control/components/role-form"

const CreateRolePage = () => (
  <RouteFocusModal prev="/settings/access-control">
    <RoleForm />
  </RouteFocusModal>
)

export default CreateRolePage
