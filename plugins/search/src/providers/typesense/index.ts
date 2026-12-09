import { ModuleProvider, Modules } from "@medusajs/framework/utils"

import TypesenseSearchService from "./service"

export default ModuleProvider(Modules.SEARCH, {
  services: [TypesenseSearchService],
})
