import { z } from "@medusajs/framework/zod"
import { AutomationActionInputSchema, AutomationConditionsSchema } from "./automation-conditions.schema"

export const UpdateAutomationSchema = z.strictObject({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  event: z.string().min(1).max(100).optional(),
  is_active: z.boolean().optional(),
  conditions: AutomationConditionsSchema.nullable().optional(),
  actions: z.array(AutomationActionInputSchema).min(1).max(10).optional(),
})

export type UpdateAutomation = z.infer<typeof UpdateAutomationSchema>
