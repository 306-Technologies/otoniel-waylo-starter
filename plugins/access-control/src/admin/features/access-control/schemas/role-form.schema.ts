import { z } from "zod"

export const RoleFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  description: z.string().trim().max(500),
  levels: z.record(z.string(), z.enum(["none", "view", "edit", "full"])),
})

export type RoleFormValues = z.infer<typeof RoleFormSchema>
