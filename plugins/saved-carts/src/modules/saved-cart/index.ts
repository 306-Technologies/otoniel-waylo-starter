import { Module } from "@medusajs/framework/utils"
import SavedCartModuleService from "./service"

export const SAVED_CART_MODULE = "savedCart"

export default Module(SAVED_CART_MODULE, {
  service: SavedCartModuleService,
})
