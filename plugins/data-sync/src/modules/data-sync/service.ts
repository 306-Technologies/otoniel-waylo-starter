import { MedusaService } from "@medusajs/framework/utils"
import SourceReference from "./models/source-reference"

class DataSyncModuleService extends MedusaService({ SourceReference }) {}

export default DataSyncModuleService
