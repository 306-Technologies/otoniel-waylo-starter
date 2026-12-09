import { model } from "@medusajs/framework/utils"
import ApprovalRequest from "./approval-request"

const ApprovalDecision = model
  .define("approval_decision", {
    id: model.id({ prefix: "apd" }).primaryKey(),
    employee_id: model.text(),
    decision: model.enum(["approved", "rejected"]),
    note: model.text().nullable(),
    approval_request: model.belongsTo(() => ApprovalRequest, {
      mappedBy: "decisions",
    }),
  })
  .indexes([
    {
      name: "IDX_approval_decision_one_per_approver",
      on: ["approval_request_id", "employee_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])

export default ApprovalDecision
