import { useParams } from "react-router-dom"
import { UserRolesDrawer } from "../../../../../features/access-control/components/user-roles-drawer"
import { useAccessUser } from "../../../../../features/access-control/queries"

const UserRolesPage = () => {
  const { id = "" } = useParams()
  const { data, error } = useAccessUser(id)

  if (error) {
    throw error
  }

  return <UserRolesDrawer user={data?.user} />
}

export default UserRolesPage
