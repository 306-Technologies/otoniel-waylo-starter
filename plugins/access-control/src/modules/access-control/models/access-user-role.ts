import { model } from "@medusajs/framework/utils"
import AccessRole from "./access-role"

const AccessUserRole = model
  .define("access_user_role", {
    id: model.id({ prefix: "acuser" }).primaryKey(),
    user_id: model.text(),
    assigned_by: model.text().nullable(),
    role: model.belongsTo(() => AccessRole, { mappedBy: "users" }),
  })
  .indexes([
    { on: ["user_id"], where: "deleted_at IS NULL" },
    { on: ["user_id", "role_id"], unique: true, where: "deleted_at IS NULL" },
  ])

export default AccessUserRole
