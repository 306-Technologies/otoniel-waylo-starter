import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import RulesTaxProvider from "./service"

export default ModuleProvider(Modules.TAX, {
  services: [RulesTaxProvider],
})
