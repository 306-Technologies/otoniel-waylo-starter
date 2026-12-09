import { MedusaService } from "@medusajs/framework/utils"
import B2BSetting from "./models/b2b-setting"

class B2BSettingsModuleService extends MedusaService({
  B2BSetting,
}) {}

export default B2BSettingsModuleService
