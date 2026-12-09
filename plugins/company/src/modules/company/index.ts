import { Module } from "@medusajs/framework/utils"
import validateBuyerIdentityConfig from "./loaders/validate-buyer-identity-config"
import CompanyModuleService from "./service"

export const COMPANY_MODULE = "company"

export default Module(COMPANY_MODULE, {
  service: CompanyModuleService,
  loaders: [validateBuyerIdentityConfig],
})
