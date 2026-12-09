import { model } from "@medusajs/framework/utils"
import AccessRole from "./access-role"

const AccessRolePermission = model
  .define("access_role_permission", {
    id: model.id({ prefix: "acperm" }).primaryKey(),
    permission: model.text(),
    role: model.belongsTo(() => AccessRole, { mappedBy: "permissions" }),
  })
  .indexes([
    {
      on: ["role_id", "permission"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])

export default AccessRolePermission
