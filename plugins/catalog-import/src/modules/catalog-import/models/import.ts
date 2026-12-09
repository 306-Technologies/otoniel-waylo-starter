import { model } from "@medusajs/framework/utils"
import type { ImportCounts } from "@waylo-commerce/types"
import type { Mapping } from "../../../import/types"
import ImportFile from "./import-file"
import ImportProduct from "./import-product"

const Import = model
  .define("import", {
    id: model.id({ prefix: "imp" }).primaryKey(),
    platform: model.enum(["shopify", "woocommerce", "bigcommerce", "magento", "wix", "opencart", "waylo"]),
    filename: model.text(),
    status: model.enum(["mapping", "previewed", "running", "completed", "canceled", "failed"]),
    columns: model.json<string[]>(),
    mapping: model.json<Mapping>(),
    missing_fields: model.json<string[]>(),
    currency_code: model.text(),
    stock_location_id: model.text().nullable(),
    sales_channel_id: model.text(),
    image_base_url: model.text().nullable(),
    counts: model.json<ImportCounts>(),
    confirmed_at: model.dateTime().nullable(),
    progressed_at: model.dateTime().nullable(),
    finished_at: model.dateTime().nullable(),
    last_error: model.text().nullable(),
    file: model.hasOne(() => ImportFile, { mappedBy: "import" }).nullable(),
    products: model.hasMany(() => ImportProduct, { mappedBy: "import" }),
  })
  .cascades({ delete: ["file", "products"] })
  // At most one running import per store, enforced by the database.
  .indexes([
    { on: ["status"], unique: true, where: "status = 'running' AND deleted_at IS NULL" },
    { on: ["platform", "created_at"] },
  ])

export default Import
