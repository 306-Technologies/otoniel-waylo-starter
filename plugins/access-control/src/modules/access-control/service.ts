import { MedusaService } from "@medusajs/framework/utils"
import { AccessRole, AccessRolePermission, AccessUserRole } from "./models"

class AccessControlModuleService extends MedusaService({
  AccessRole,
  AccessRolePermission,
  AccessUserRole,
}) {}

export default AccessControlModuleService
