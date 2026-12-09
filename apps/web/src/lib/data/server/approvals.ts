import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { FEATURES } from "@/lib/features"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import {
  ApprovalRequest,
  ApprovalRequestStatus,
  CartB2BStatus,
  StoreApprovalRequestResponse,
  StoreApprovalRequestsResponse,
} from "@/types/approval"

// The approval plugin's store routes. The backend decides every rule; these
// only read state and send the buyer's or approver's action.

// Actions return the backend's code and message rather than throwing, so the
// caller can show the reason.
export type ApprovalActionResult =
  | { approval_request: ApprovalRequest; error?: never }
  | { approval_request?: never; error: { code: string | null; message: string } }

const toActionError = (error: unknown): ApprovalActionResult => {
  const isObject = typeof error === "object" && error !== null
  const code =
    isObject && "code" in error && typeof error.code === "string"
      ? error.code
      : null
  const message =
    isObject && "message" in error && typeof error.message === "string"
      ? error.message
      : ""

  return {
    error: { code, message: message || "Something went wrong. Try again." },
  }
}

export const retrieveCartB2BStatus = async (
  cartId: string
): Promise<CartB2BStatus | null> => {
  const headers = await getAuthHeaders()
  if (!FEATURES.approvals || !("authorization" in headers)) return null

  return sdk.client
    .fetch<{ b2b_status: CartB2BStatus }>(`/store/carts/${cartId}/b2b-status`, {
      method: "GET",
      headers,
    })
    .then(({ b2b_status }) => b2b_status)
    .catch(() => null)
}

export const requestCartApproval = async (
  cartId: string
): Promise<ApprovalActionResult> => {
  try {
    const { approval_request } =
      await sdk.client.fetch<StoreApprovalRequestResponse>(
        `/store/carts/${cartId}/approval-requests`,
        { method: "POST", headers: await getAuthHeaders() }
      )

    return { approval_request }
  } catch (error) {
    return toActionError(error)
  }
}

export const listApprovalRequests = async ({
  status,
  offset = 0,
  limit = 20,
}: {
  status?: ApprovalRequestStatus
  offset?: number
  limit?: number
} = {}): Promise<StoreApprovalRequestsResponse> => {
  if (!FEATURES.approvals) {
    return { approval_requests: [], count: 0, limit, offset }
  }

  return sdk.client.fetch<StoreApprovalRequestsResponse>(
    `/store/approval-requests`,
    {
      method: "GET",
      query: { status, offset, limit, order: "-created_at" },
      headers: await getAuthHeaders(),
    }
  )
}

export const decideApprovalRequest = async (
  approvalRequestId: string,
  decision: "approved" | "rejected",
  note?: string
): Promise<ApprovalActionResult> => {
  try {
    const { approval_request } =
      await sdk.client.fetch<StoreApprovalRequestResponse>(
        `/store/approval-requests/${approvalRequestId}/decisions`,
        {
          method: "POST",
          headers: await getAuthHeaders(),
          body: note ? { decision, note } : { decision },
        }
      )

    return { approval_request }
  } catch (error) {
    return toActionError(error)
  }
}
