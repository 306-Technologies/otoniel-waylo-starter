import { model } from "@medusajs/framework/utils"

const SavedCart = model
  .define("saved_cart", {
    id: model.id({ prefix: "scart" }).primaryKey(),
    cart_id: model.text(),
    customer_id: model.text(),
    company_id: model.text().nullable(),
    name: model.text(),
    shared: model.boolean().default(false),
  })
  .indexes([
    { on: ["cart_id"], unique: true, where: "deleted_at IS NULL" },
    { on: ["customer_id"], where: "deleted_at IS NULL" },
    { on: ["company_id", "shared"], where: "deleted_at IS NULL" },
  ])

export default SavedCart
