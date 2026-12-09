import type { CompanyRole, EmployeeStatus } from "@waylo-commerce/types"
import type { EmployeeRuleErrorCode } from "../errors"

export type EmployeeChangeActor =
  // Merchant admin users act on any company and any role.
  | { kind: "merchant" }
  | { kind: "employee"; employee_id: string; role: CompanyRole }

export type EmployeeChange =
  | { kind: "role"; role: CompanyRole }
  | { kind: "remove" }
  | { kind: "spending_limit" }

export type EmployeeChangeCheck = {
  actor: EmployeeChangeActor
  target: { id: string; role: CompanyRole; status: EmployeeStatus }
  change: EmployeeChange
  // Active owners in the company, including the target if it is one.
  active_owner_count: number
}

// The owner rules from ADR 0003 and the contract, in a fixed order. Returns
// the broken rule's code, or null when the change is allowed.
export function checkEmployeeChange({
  actor,
  target,
  change,
  active_owner_count,
}: EmployeeChangeCheck): EmployeeRuleErrorCode | null {
  if (actor.kind === "employee" && actor.employee_id === target.id) {
    return "self_modification"
  }

  const touchesOwner =
    target.role === "owner" ||
    (change.kind === "role" && change.role === "owner")

  if (touchesOwner && actor.kind === "employee" && actor.role !== "owner") {
    return "owner_required"
  }

  const losesOwner =
    target.role === "owner" &&
    target.status === "active" &&
    (change.kind === "remove" ||
      (change.kind === "role" && change.role !== "owner"))

  if (losesOwner && active_owner_count <= 1) {
    return "last_owner"
  }

  return null
}
