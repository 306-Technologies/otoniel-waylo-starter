import type { components as AdminComponents } from "./generated/admin-api";
import type { components as StoreComponents } from "./generated/store-api";

/**
 * Approval types generated from docs/specs/openapi, which is the source of
 * truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = StoreComponents["schemas"];

export type ApprovalRequestStatus = Schemas["ApprovalRequestStatus"];

export type ApprovalReason = Schemas["ApprovalReason"];

export type ApprovalErrorCode = Schemas["ApprovalErrorCode"];

export type ApprovalRequest = Schemas["ApprovalRequest"];

export type ApprovalDecision = Schemas["ApprovalDecision"];

export type ApprovalPerson = Schemas["ApprovalPerson"];

export type CartB2BStatus = Schemas["CartB2BStatus"];

export type B2BBlockingCode = Schemas["B2BBlockingCode"];

export type ApprovalThresholds = AdminComponents["schemas"]["ApprovalThresholds"];
