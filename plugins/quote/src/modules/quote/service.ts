import { MedusaService } from "@medusajs/framework/utils"
import { Quote, QuoteMessage } from "./models"

class QuoteModuleService extends MedusaService({
  Quote,
  QuoteMessage,
}) {}

export default QuoteModuleService
