import { MedusaService } from "@medusajs/framework/utils"
import { Automation, AutomationAction, AutomationDelivery, AutomationDeliveryAttempt } from "./models"

class AutomationModuleService extends MedusaService({
  Automation,
  AutomationAction,
  AutomationDelivery,
  AutomationDeliveryAttempt,
}) {}

export default AutomationModuleService
