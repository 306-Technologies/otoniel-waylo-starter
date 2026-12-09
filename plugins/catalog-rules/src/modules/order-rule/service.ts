import { MedusaService } from "@medusajs/framework/utils"
import ProductQuantityRule from "./models/product-quantity-rule"
import QuantityRule from "./models/quantity-rule"

class QuantityRuleModuleService extends MedusaService({ QuantityRule, ProductQuantityRule }) {}

export default QuantityRuleModuleService
