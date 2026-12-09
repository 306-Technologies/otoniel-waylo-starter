import { MedusaService } from "@medusajs/framework/utils"
import { ApprovalDecision, ApprovalRequest } from "./models"

class ApprovalModuleService extends MedusaService({
  ApprovalRequest,
  ApprovalDecision,
}) {}

export default ApprovalModuleService
