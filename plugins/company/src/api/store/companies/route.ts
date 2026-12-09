import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { StoreCreateCompany } from "../../../schemas/companies"
import { signupCompanyWorkflow } from "../../../workflows/signup-company"
import {
  toStoreCompany,
  type StoreCompanyResponse,
} from "../../projections/company"

// Company signup. Accepts a registration token (no customer yet, so
// actor_id is empty) or a signed-in customer without a company.
export async function POST(
  req: AuthenticatedMedusaRequest<StoreCreateCompany>,
  res: MedusaResponse<{ company: StoreCompanyResponse }>
) {
  const { result } = await signupCompanyWorkflow(req.scope).run({
    input: {
      ...req.validatedBody,
      auth_identity_id: req.auth_context.auth_identity_id,
      customer_id: req.auth_context.actor_id || undefined,
    },
  })

  res.status(201).json({ company: toStoreCompany(result) })
}
