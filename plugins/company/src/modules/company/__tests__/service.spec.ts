import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { COMPANY_MODULE } from ".."
import {
  Company,
  CompanyAddress,
  CompanyCredit,
  Employee,
  NetTermsOrder,
  SalesRepAssignment,
  SalesRepOrder,
  SpendingLimit,
} from "../models"
import type CompanyModuleService from "../service"

jest.setTimeout(60 * 1000)

moduleIntegrationTestRunner<CompanyModuleService>({
  moduleName: COMPANY_MODULE,
  moduleModels: [
    Company,
    CompanyAddress,
    CompanyCredit,
    Employee,
    NetTermsOrder,
    SalesRepAssignment,
    SalesRepOrder,
    SpendingLimit,
  ],
  resolve: "./src/modules/company",
  testSuite: ({ service }) => {
    const createCompany = (customerGroupId: string) =>
      service.createCompanies({
        name: "Northwind Supply",
        email: "purchasing@northwind.example",
        currency_code: "usd",
        customer_group_id: customerGroupId,
      })

    describe("CompanyModuleService", () => {
      it("creates a company with defaults", async () => {
        const company = await createCompany("cusgroup_a")

        expect(company.status).toBe("active")
        expect(company.settings_override).toBeNull()
      })

      it("allows one company per customer group", async () => {
        await createCompany("cusgroup_a")

        await expect(createCompany("cusgroup_a")).rejects.toThrow()
      })

      describe("employees", () => {
        it("links an employee to its company", async () => {
          const company = await createCompany("cusgroup_a")
          await service.createEmployees({
            company_id: company.id,
            customer_id: "cus_a",
            role: "owner",
          })

          const [stored] = await service.listEmployees(
            { customer_id: "cus_a" },
            { relations: ["company"] }
          )

          expect(stored?.status).toBe("active")
          expect(stored?.company.id).toBe(company.id)
        })

        it("allows a customer in only one company at a time", async () => {
          const first = await createCompany("cusgroup_a")
          const second = await createCompany("cusgroup_b")
          const employee = await service.createEmployees({
            company_id: first.id,
            customer_id: "cus_a",
            role: "buyer",
          })

          await expect(
            service.createEmployees({
              company_id: second.id,
              customer_id: "cus_a",
              role: "buyer",
            })
          ).rejects.toThrow()

          await service.updateEmployees({ id: employee.id, status: "removed" })

          const moved = await service.createEmployees({
            company_id: second.id,
            customer_id: "cus_a",
            role: "buyer",
          })

          expect(moved.status).toBe("active")
        })
      })

      describe("addresses", () => {
        const address = (companyId: string, overrides: object) => ({
          company_id: companyId,
          type: "shipping" as const,
          address_1: "100 Dock Road",
          country_code: "us",
          ...overrides,
        })

        it("allows one default address per type", async () => {
          const company = await createCompany("cusgroup_a")
          await service.createCompanyAddresses([
            address(company.id, { is_default: true }),
            address(company.id, { type: "billing", is_default: true }),
            address(company.id, { is_default: false }),
          ])

          await expect(
            service.createCompanyAddresses(
              address(company.id, { is_default: true })
            )
          ).rejects.toThrow()
        })

        it("frees the default slot when the default is deleted", async () => {
          const company = await createCompany("cusgroup_a")
          const original = await service.createCompanyAddresses(
            address(company.id, { is_default: true })
          )

          await service.softDeleteCompanyAddresses(original.id)
          const replacement = await service.createCompanyAddresses(
            address(company.id, { is_default: true })
          )

          expect(replacement.is_default).toBe(true)
        })
      })

      describe("sales rep assignments", () => {
        it("assigns a user to a company once", async () => {
          const company = await createCompany("cusgroup_a")
          const assignment = { company_id: company.id, user_id: "user_a" }
          await service.createSalesRepAssignments(assignment)

          await expect(
            service.createSalesRepAssignments(assignment)
          ).rejects.toThrow()
        })

        it("soft-deletes and restores assignments with their company", async () => {
          const company = await createCompany("cusgroup_a")
          const assignment = { company_id: company.id, user_id: "user_a" }
          const removed = await service.createSalesRepAssignments(assignment)
          await service.deleteSalesRepAssignments(removed.id)
          await service.createSalesRepAssignments(assignment)

          await service.softDeleteCompanies(company.id)
          expect(
            await service.listSalesRepAssignments({ user_id: "user_a" })
          ).toHaveLength(0)

          await service.restoreCompanies(company.id)
          expect(
            await service.listSalesRepAssignments({ user_id: "user_a" })
          ).toHaveLength(1)
        })

        it("hard-deletes an assignment of a soft-deleted company", async () => {
          const company = await createCompany("cusgroup_a")
          const assignment = await service.createSalesRepAssignments({
            company_id: company.id,
            user_id: "user_a",
          })

          await service.softDeleteCompanies(company.id)
          await service.deleteSalesRepAssignments(assignment.id)
          await service.restoreCompanies(company.id)

          expect(
            await service.listSalesRepAssignments(
              { user_id: "user_a" },
              { withDeleted: true }
            )
          ).toHaveLength(0)
        })
      })
    })
  },
})
