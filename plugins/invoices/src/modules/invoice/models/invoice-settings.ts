import { model } from "@medusajs/framework/utils"

const InvoiceSettings = model.define("invoice_settings", {
  id: model.id({ prefix: "invset" }).primaryKey(),
  company_name: model.text().nullable(),
  address: model.text().nullable(),
  tax_id: model.text().nullable(),
  email: model.text().nullable(),
  phone: model.text().nullable(),
  logo_file_id: model.text().nullable(),
  number_prefix: model.text().default("INV-"),
  next_number: model.number().default(1),
  notes: model.text().nullable(),
})

export default InvoiceSettings
