import { MathBN } from "@medusajs/framework/utils"
import type {
  ApprovalReason,
  ApprovalThresholds,
  B2BSettings,
  CompanySettingsOverride,
  OverLimitAction,
} from "@waylo-commerce/types"

export type ApprovalSettings = {
  enabled: boolean
  threshold_amount: ApprovalThresholds
  required_approvals: number
  request_ttl_hours: number
  allow_self_approval: boolean
}

type TenantApprovalSettings = Pick<
  B2BSettings,
  | "approval.enabled"
  | "approval.threshold_amount"
  | "approval.required_approvals"
  | "approval.request_ttl_hours"
  | "approval.allow_self_approval"
>

export function resolveApprovalSettings(
  settings: TenantApprovalSettings,
  override: CompanySettingsOverride | null
): ApprovalSettings {
  return {
    enabled: override?.["approval.enabled"] ?? settings["approval.enabled"],
    threshold_amount:
      override?.["approval.threshold_amount"] ??
      settings["approval.threshold_amount"],
    required_approvals:
      override?.["approval.required_approvals"] ??
      settings["approval.required_approvals"],
    request_ttl_hours:
      override?.["approval.request_ttl_hours"] ??
      settings["approval.request_ttl_hours"],
    allow_self_approval:
      override?.["approval.allow_self_approval"] ??
      settings["approval.allow_self_approval"],
  }
}

export type ApprovalPolicyInput = {
  settings: ApprovalSettings
  cart_total: number
  currency_code: string
  spending_limit_exceeded: boolean
  over_limit_action: OverLimitAction
}

// Which policies make this cart need approval (ADR 0005). A currency with no
// threshold needs approval for every cart while approvals are on.
export function approvalReasons({
  settings,
  cart_total,
  currency_code,
  spending_limit_exceeded,
  over_limit_action,
}: ApprovalPolicyInput): ApprovalReason[] {
  const reasons: ApprovalReason[] = []

  if (settings.enabled) {
    const threshold = settings.threshold_amount[currency_code.toLowerCase()]

    if (threshold === undefined || MathBN.gte(cart_total, threshold)) {
      reasons.push("threshold")
    }
  }

  if (spending_limit_exceeded && over_limit_action === "require_approval") {
    reasons.push("spending_limit")
  }

  return reasons
}
