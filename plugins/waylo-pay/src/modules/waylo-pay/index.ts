import { Module } from "@medusajs/framework/utils"
import WayloPayModuleService from "./service"

export const WAYLO_PAY_MODULE = "wayloPay"

export default Module(WAYLO_PAY_MODULE, {
  service: WayloPayModuleService,
})
