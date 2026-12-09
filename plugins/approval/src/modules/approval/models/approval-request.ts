import { model } from "@medusajs/framework/utils"
import type { ApprovalRequestStatus } from "@waylo-commerce/types"
import ApprovalDecision from "./approval-decision"

const STATUSES: ApprovalRequestStatus[] = [
  "pending",
  "approved",
  "rejected",
  "invalidated",
  "expired",
]

// One request per approval attempt on a cart. `cart_snapshot_hash` covers
// everything checkout depends on, so a changed cart no longer matches.
const ApprovalRequest = model
  .define("approval_request", {
    id: model.id({ prefix: "apr" }).primaryKey(),
    cart_id: model.text(),
    company_id: model.text(),
    requested_by: model.text(),
    status: model.enum(STATUSES).default("pending"),
    reasons: model.array(),
    required_approvals: model.number(),
    cart_snapshot_hash: model.text(),
    cart_total: model.bigNumber(),
    currency_code: model.text(),
    expires_at: model.dateTime(),
    decisions: model.hasMany(() => ApprovalDecision, {
      mappedBy: "approval_request",
    }),
  })
  .indexes([
    {
      name: "IDX_approval_request_one_open_per_cart",
      on: ["cart_id"],
      unique: true,
      where: "status IN ('pending', 'approved') AND deleted_at IS NULL",
    },
    { on: ["company_id", "status"] },
  ])

export default ApprovalRequest
