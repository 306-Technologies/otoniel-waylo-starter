import { MedusaError } from "@medusajs/framework/utils"
import type { CompanyMembership } from "@waylo-commerce/types"
import { assertCompanyPermission } from "../assert-company-permission"

const member = (
  overrides: Partial<CompanyMembership> = {},
): CompanyMembership => ({
  company_id: "comp_1",
  employee_id: "emp_1",
  role: "buyer",
  status: "active",
  company_status: "active",
  permissions: ["shop"],
  ...overrides,
})

const failure = (fn: () => unknown) => {
  try {
    fn()
  } catch (error) {
    if (error instanceof MedusaError) {
      return { type: error.type, code: error.code }
    }
    throw error
  }
  throw new Error("expected a MedusaError")
}

describe("assertCompanyPermission", () => {
  const write = { permission: "shop", requireActiveCompany: true } as const
  const read = { permission: "shop", requireActiveCompany: false } as const

  it("returns the membership when the role has the permission", () => {
    expect(assertCompanyPermission(member(), write).employee_id).toBe("emp_1")
  })

  it("is not found when the caller has no company", () => {
    expect(failure(() => assertCompanyPermission(null, read))).toEqual({
      type: MedusaError.Types.NOT_FOUND,
      code: undefined,
    })
  })

  it("is forbidden when the role lacks the permission", () => {
    expect(
      failure(() =>
        assertCompanyPermission(member(), {
          permission: "manage_employees",
          requireActiveCompany: false,
        }),
      ),
    ).toEqual({ type: MedusaError.Types.FORBIDDEN, code: "permission_denied" })
  })

  it("is forbidden for an invited employee, even for `any`", () => {
    expect(
      failure(() =>
        assertCompanyPermission(
          member({ status: "invited", permissions: [] }),
          {
            permission: "any",
            requireActiveCompany: false,
          },
        ),
      ),
    ).toEqual({ type: MedusaError.Types.FORBIDDEN, code: "permission_denied" })
  })

  it("allows any active employee for `any`", () => {
    expect(
      assertCompanyPermission(member({ permissions: [] }), {
        permission: "any",
        requireActiveCompany: false,
      }).employee_id,
    ).toBe("emp_1")
  })

  it.each(["pending", "suspended"] as const)(
    "lets a %s company read but not write",
    (company_status) => {
      expect(
        assertCompanyPermission(member({ company_status }), read),
      ).toBeTruthy()
      expect(
        failure(() =>
          assertCompanyPermission(member({ company_status }), write),
        ),
      ).toEqual({
        type: MedusaError.Types.NOT_ALLOWED,
        code: "company_not_active",
      })
    },
  )

  it("checks the permission before the company status", () => {
    expect(
      failure(() =>
        assertCompanyPermission(member({ company_status: "suspended" }), {
          permission: "manage_company",
          requireActiveCompany: true,
        }),
      ),
    ).toEqual({ type: MedusaError.Types.FORBIDDEN, code: "permission_denied" })
  })
})
