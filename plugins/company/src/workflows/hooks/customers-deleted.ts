import type { IEventBusModuleService } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  Modules,
} from "@medusajs/framework/utils"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import { deleteCustomersWorkflow } from "@medusajs/medusa/core-flows"
import type { EmployeeStatus } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../modules/company"
import type CompanyModuleService from "../../modules/company/service"

// A deleted customer can't stay an employee. Medusa deletes the customer
// whatever we say, so a deleted last owner leaves the company with no owner;
// we log it so the merchant can assign one.
deleteCustomersWorkflow.hooks.customersDeleted(
  async ({ ids }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const employees = await companies.listEmployees(
      { customer_id: ids, status: ["invited", "active"] },
      { select: ["id", "status", "role"], relations: ["company"] }
    )

    if (!employees.length) {
      return new StepResponse(undefined, [])
    }

    await companies.updateEmployees(
      employees.map(({ id }) => ({ id, status: "removed" as const }))
    )

    const eventBus = container.resolve<IEventBusModuleService>(Modules.EVENT_BUS)
    await eventBus.emit(
      employees.map((employee) => ({
        name: "employee.removed",
        data: { id: employee.id, company_id: employee.company.id },
      }))
    )

    const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
    for (const employee of employees.filter(({ role }) => role === "owner")) {
      const [, owners] = await companies.listAndCountEmployees(
        { company: { id: employee.company.id }, role: "owner", status: "active" },
        { select: ["id"] }
      )

      if (owners === 0) {
        logger.warn(
          `[company:customers-deleted] Company ${employee.company.id} has no active owner after its owner's customer account was deleted`
        )
      }
    }

    return new StepResponse(
      undefined,
      employees.map(({ id, status }) => ({ id, status }))
    )
  },
  async (
    previous: { id: string; status: EmployeeStatus }[] | undefined,
    { container }
  ) => {
    if (!previous?.length) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.updateEmployees(previous)
  }
)
