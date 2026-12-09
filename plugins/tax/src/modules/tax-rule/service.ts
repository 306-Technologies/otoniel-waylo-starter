import { MedusaService } from "@medusajs/framework/utils"
import TaxRule from "./models/tax-rule"
import VariantMeasure from "./models/variant-measure"

class TaxRuleModuleService extends MedusaService({ TaxRule, VariantMeasure }) {}

export default TaxRuleModuleService
