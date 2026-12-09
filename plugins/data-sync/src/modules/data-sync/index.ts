import { Module } from "@medusajs/framework/utils"
import DataSyncModuleService from "./service"

export const DATA_SYNC_MODULE = "dataSync"

export default Module(DATA_SYNC_MODULE, {
  service: DataSyncModuleService,
})
