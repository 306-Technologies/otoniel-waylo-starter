import { model } from "@medusajs/framework/utils"
import Import from "./import"

// The uploaded file, base64, kept apart so reading an import never loads it (ADR 0022).
const ImportFile = model.define("import_file", {
  id: model.id({ prefix: "impf" }).primaryKey(),
  content: model.text(),
  import: model.belongsTo(() => Import, { mappedBy: "file" }),
})

export default ImportFile
