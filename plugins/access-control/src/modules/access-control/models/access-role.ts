import { model } from "@medusajs/framework/utils"
import AccessRolePermission from "./access-role-permission"
import AccessUserRole from "./access-user-role"

const AccessRole = model
  .define("access_role", {
    id: model.id({ prefix: "acrole" }).primaryKey(),
    name: model.text().searchable(),
    description: model.text().nullable(),
    is_super_admin: model.boolean().default(false),
    is_system: model.boolean().default(false),
    permissions: model.hasMany(() => AccessRolePermission, {
      mappedBy: "role",
    }),
    users: model.hasMany(() => AccessUserRole, { mappedBy: "role" }),
  })
  .cascades({ delete: ["permissions", "users"] })
  .indexes([{ on: ["name"], unique: true, where: "deleted_at IS NULL" }])

export default AccessRole
