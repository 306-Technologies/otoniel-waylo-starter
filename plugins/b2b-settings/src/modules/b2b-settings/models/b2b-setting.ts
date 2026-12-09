import { model } from "@medusajs/framework/utils"
import type { B2BSettings } from "@waylo-commerce/types"

const B2BSetting = model.define("b2b_setting", {
  id: model.id({ prefix: "b2bset" }).primaryKey(),
  key: model.text().unique(),
  value: model.json<B2BSettings[keyof B2BSettings]>(),
  updated_by: model.text().nullable(),
})

export default B2BSetting
