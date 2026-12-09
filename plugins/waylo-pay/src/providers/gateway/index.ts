import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import { AchPaymentProviderService, CardPaymentProviderService } from "./service"

export default ModuleProvider(Modules.PAYMENT, {
  services: [CardPaymentProviderService, AchPaymentProviderService],
})
