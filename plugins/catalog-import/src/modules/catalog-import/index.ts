import { Module } from "@medusajs/framework/utils"
import ImportModuleService from "./service"

export const IMPORT_MODULE = "import"

export default Module(IMPORT_MODULE, {
  service: ImportModuleService,
})
