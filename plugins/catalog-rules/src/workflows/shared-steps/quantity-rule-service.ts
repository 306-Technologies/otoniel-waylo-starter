import type { MedusaContainer } from "@medusajs/framework/types"
import { QUANTITY_RULE_MODULE } from "../../modules/order-rule"
import type QuantityRuleModuleService from "../../modules/order-rule/service"

export const quantityRuleService = (container: MedusaContainer) =>
  container.resolve<QuantityRuleModuleService>(QUANTITY_RULE_MODULE)
