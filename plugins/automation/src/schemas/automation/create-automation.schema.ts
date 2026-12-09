import { z } from "@medusajs/framework/zod"
import { AutomationActionInputSchema, AutomationConditionsSchema } from "./automation-conditions.schema"

export const CreateAutomationSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).nullable().optional(),
  event: z.string().min(1).max(100),
  is_active: z.boolean().optional(),
  conditions: AutomationConditionsSchema.nullable().optional(),
  actions: z.array(AutomationActionInputSchema).min(1).max(10),
})

export type CreateAutomation = z.infer<typeof CreateAutomationSchema>
