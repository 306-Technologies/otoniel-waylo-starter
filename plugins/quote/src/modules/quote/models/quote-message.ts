import { model } from "@medusajs/framework/utils"
import Quote from "./quote"

// One of admin_id or customer_id is set, depending on who wrote it.
const QuoteMessage = model.define("quote_message", {
  id: model.id({ prefix: "qmsg" }).primaryKey(),
  text: model.text(),
  item_id: model.text().nullable(),
  admin_id: model.text().nullable(),
  customer_id: model.text().nullable(),
  quote: model.belongsTo(() => Quote, { mappedBy: "messages" }),
})

export default QuoteMessage
