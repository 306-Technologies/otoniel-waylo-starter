import { RouteFocusModal } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { RoleForm } from "../../../../../features/access-control/components/role-form"
import { useAccessRole } from "../../../../../features/access-control/queries"

const EditRolePage = () => {
  const { id = "" } = useParams()
  const { data, error } = useAccessRole(id)

  if (error) {
    throw error
  }

  return (
    <RouteFocusModal prev="/settings/access-control">
      {data && <RoleForm role={data.access_role} />}
    </RouteFocusModal>
  )
}

export default EditRolePage
