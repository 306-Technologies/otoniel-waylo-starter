import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { EmployeeSpending } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../../../../../../modules/company"
import type CompanyModuleService from "../../../../../../../modules/company/service"
import type { GetSpendingQuery } from "../../../../../../../schemas/spending"
import { getEmployeeSpending } from "../../../../../../../spending/get-employee-spending"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, GetSpendingQuery>,
  res: MedusaResponse<{ spending: EmployeeSpending }>
) {
  const companies = req.scope.resolve<CompanyModuleService>(COMPANY_MODULE)
  const [employee] = await companies.listEmployees(
    { id: req.params.employee_id, company: { id: req.params.id } },
    { select: ["id", "customer_id"], take: 1 }
  )

  if (!employee) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Employee with id ${req.params.employee_id} was not found`
    )
  }

  const { spending } = await getEmployeeSpending(req.scope, {
    company_id: req.params.id,
    employee_id: employee.id,
    customer_id: employee.customer_id,
    currency_code: req.validatedQuery.currency_code,
  })

  res.status(200).json({ spending })
}
