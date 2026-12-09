import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { APPROVAL_MODULE } from ".."
import { ApprovalDecision, ApprovalRequest } from "../models"
import type ApprovalModuleService from "../service"

jest.setTimeout(60 * 1000)

moduleIntegrationTestRunner<ApprovalModuleService>({
  moduleName: APPROVAL_MODULE,
  moduleModels: [ApprovalRequest, ApprovalDecision],
  resolve: "./src/modules/approval",
  testSuite: ({ service }) => {
    const createRequest = (cartId: string) =>
      service.createApprovalRequests({
        cart_id: cartId,
        company_id: "comp_1",
        requested_by: "emp_buyer",
        reasons: ["threshold"],
        required_approvals: 1,
        cart_snapshot_hash: "hash",
        cart_total: 120,
        currency_code: "eur",
        expires_at: new Date(Date.now() + 3600 * 1000),
      })

    describe("ApprovalModuleService", () => {
      it("creates a pending request", async () => {
        const request = await createRequest("cart_1")

        expect(request.status).toBe("pending")
        expect(request.reasons).toEqual(["threshold"])
      })

      it("allows one open request per cart", async () => {
        const first = await createRequest("cart_1")

        await expect(createRequest("cart_1")).rejects.toThrow()

        await service.updateApprovalRequests({ id: first.id, status: "approved" })
        await expect(createRequest("cart_1")).rejects.toThrow()

        await service.updateApprovalRequests({ id: first.id, status: "invalidated" })
        expect((await createRequest("cart_1")).status).toBe("pending")
      })

      it("allows one decision per approver on a request", async () => {
        const request = await createRequest("cart_2")
        const decide = (employeeId: string) =>
          service.createApprovalDecisions({
            approval_request_id: request.id,
            employee_id: employeeId,
            decision: "approved",
            note: null,
          })

        await decide("emp_admin")
        await expect(decide("emp_admin")).rejects.toThrow()
        await decide("emp_owner")

        const [withDecisions] = await service.listApprovalRequests(
          { id: request.id },
          { relations: ["decisions"] }
        )
        expect(withDecisions.decisions).toHaveLength(2)
      })
    })
  },
})
