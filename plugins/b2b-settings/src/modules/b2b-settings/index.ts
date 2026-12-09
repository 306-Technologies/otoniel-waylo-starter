import { Module } from "@medusajs/framework/utils"
import B2BSettingsModuleService from "./service"

export const B2B_SETTINGS_MODULE = "b2bSettings"

export default Module(B2B_SETTINGS_MODULE, {
  service: B2BSettingsModuleService,
})
