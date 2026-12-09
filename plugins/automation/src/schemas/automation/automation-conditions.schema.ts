import { z } from "@medusajs/framework/zod"

export const AutomationConditionSchema = z.strictObject({
  field: z.string().min(1).max(100),
  operator: z.enum(["eq", "neq", "gt", "gte", "lt", "lte", "contains", "in", "exists"]),
  value: z
    .union([z.string().max(500), z.number(), z.boolean(), z.array(z.string().max(500)).max(50), z.null()])
    .optional(),
})

export const AutomationConditionsSchema = z.strictObject({
  match: z.enum(["all", "any"]),
  rules: z.array(AutomationConditionSchema).max(20),
})

export const AutomationActionInputSchema = z.strictObject({
  id: z.string().min(1).optional(),
  type: z.enum(["webhook", "email", "slack"]),
  config: z.strictObject({
    url: z.string().max(2000).optional(),
    to: z.array(z.string().max(320)).max(20).optional(),
    template: z.string().max(200).optional(),
    webhook_url: z.string().max(2000).optional(),
    text: z.string().max(2000).optional(),
  }),
})
