import type { MedusaContainer } from "@medusajs/framework/types"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import type { CompanyMembership } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"
import { resolveCompanyPermissions } from "./resolve-permissions"

// The caller's company, role, and effective permissions, or null when the
// customer has no company. Removed employees count as having no company.
// Invited employees get a membership with no permissions.
export async function getCompanyMembership(
  container: MedusaContainer,
  customerId: string,
): Promise<CompanyMembership | null> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  // The database allows one non-removed employee per customer.
  const [employee] = await companies.listEmployees(
    { customer_id: customerId, status: ["invited", "active"] },
    { relations: ["company"], take: 1 },
  )

  if (!employee?.company) {
    return null
  }

  const settings = await getB2BSettings(container)
  const permissions =
    employee.status === "active"
      ? resolveCompanyPermissions(
          employee.role,
          settings["company.role_permissions"],
          employee.company.settings_override,
        )
      : []

  return {
    company_id: employee.company.id,
    employee_id: employee.id,
    role: employee.role,
    status: employee.status,
    company_status: employee.company.status,
    permissions,
  }
}
