import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { setRequestMembership } from "../../../membership/request-membership"
import { requireCompanyPermission } from "../require-company-permission"

const run = (
  req: object,
  check: Parameters<typeof requireCompanyPermission>[0],
) => {
  const next = jest.fn()
  requireCompanyPermission(check)(
    req as unknown as MedusaRequest,
    {} as unknown as MedusaResponse,
    next,
  )
  return next
}

describe("requireCompanyPermission", () => {
  const check = {
    permission: "manage_employees",
    requireActiveCompany: true,
  } as const

  it("calls next with no error when allowed", () => {
    const req = {}
    setRequestMembership(req, {
      company_id: "comp_1",
      employee_id: "emp_1",
      role: "owner",
      status: "active",
      company_status: "active",
      permissions: ["manage_employees"],
    })

    expect(run(req, check)).toHaveBeenCalledWith()
  })

  it("passes the permission error to next", () => {
    const req = {}
    setRequestMembership(req, {
      company_id: "comp_1",
      employee_id: "emp_1",
      role: "buyer",
      status: "active",
      company_status: "active",
      permissions: ["shop"],
    })

    const error = run(req, check).mock.calls[0][0]

    expect(error).toBeInstanceOf(MedusaError)
    expect(error.code).toBe("permission_denied")
  })

  it("fails loudly when the membership middleware didn't run", () => {
    const error = run({}, check).mock.calls[0][0]

    expect(error).toBeInstanceOf(MedusaError)
    expect(error.type).toBe(MedusaError.Types.UNEXPECTED_STATE)
  })
})
