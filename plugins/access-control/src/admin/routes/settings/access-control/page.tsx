import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { LockClosedSolid } from "@medusajs/icons"
import { RolesSection } from "../../../features/access-control/components/roles-section"
import { UsersSection } from "../../../features/access-control/components/users-section"

// Widgets can be added to this page in the `access_role.list` zone.
const AccessControlPage = () => (
  <LayoutComposer
    widgetsZonePrefix="access_role.list"
    preferredLayoutId="core:single-column"
    sections={{
      main: (
        <>
          <LayoutComposer.Entry id="AccessControlRolesSection">
            <RolesSection />
          </LayoutComposer.Entry>
          <LayoutComposer.Entry id="AccessControlUsersSection">
            <UsersSection />
          </LayoutComposer.Entry>
        </>
      ),
    }}
  />
)

export const config = defineRouteConfig({
  label: "Roles & Permissions",
  icon: LockClosedSolid,
})

export const handle = {
  breadcrumb: () => "Roles & Permissions",
}

export default AccessControlPage
