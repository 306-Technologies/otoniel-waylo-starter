import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { z } from "@medusajs/framework/zod"

// OAuth clients expect RFC 6749 errors ({ error, error_description }), not
// Medusa's, so the OAuth routes validate their bodies here.
export function validateOAuthBody(schema: z.ZodType, error: string) {
  return (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
    const parsed = schema.safeParse(req.body ?? {})
    if (!parsed.success) {
      const issue = parsed.error.issues[0]
      res.setHeader("Cache-Control", "no-store")
      return res.status(400).json({
        error,
        error_description: issue ? `${issue.path.join(".") || "body"}: ${issue.message}` : "Invalid request",
      })
    }
    req.validatedBody = parsed.data
    next()
  }
}
