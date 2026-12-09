import { model } from "@medusajs/framework/utils"

// One row per actor: the calls made in the current one-minute window.
const McpRateCounter = model
  .define("mcp_rate_counter", {
    id: model.id({ prefix: "mcprate" }).primaryKey(),
    key: model.text(),
    window_start: model.dateTime(),
    count: model.number(),
  })
  .indexes([{ on: ["key"], unique: true }])

export default McpRateCounter
