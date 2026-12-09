import { Module } from "@medusajs/framework/utils"
import validateCmsSyncConfig from "./loaders/validate-config"
import CmsSyncModuleService from "./service"

export const CMS_SYNC_MODULE = "cms_sync"

export default Module(CMS_SYNC_MODULE, {
  service: CmsSyncModuleService,
  loaders: [validateCmsSyncConfig],
})
