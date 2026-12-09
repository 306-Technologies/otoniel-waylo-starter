import { sdk } from "../../lib/sdk"
import type {
  AutomationEventsResponse,
  AutomationResponse,
  CreateAutomation,
  DeliveryResponse,
  ListAutomationsResponse,
  ListDeliveriesQuery,
  ListDeliveriesResponse,
  ListQuery,
  RotateSecretResponse,
  SavedAutomationResponse,
  TestAutomationResponse,
  UpdateAutomation,
} from "./types"

const path = (id: string) => `/admin/automations/${encodeURIComponent(id)}`

export const automationsApi = {
  events: () => sdk.client.fetch<AutomationEventsResponse>("/admin/automations/events"),
  list: (query: ListQuery) => sdk.client.fetch<ListAutomationsResponse>("/admin/automations", { query }),
  retrieve: (id: string) => sdk.client.fetch<AutomationResponse>(path(id)),
  create: (body: CreateAutomation) =>
    sdk.client.fetch<SavedAutomationResponse>("/admin/automations", { method: "POST", body }),
  update: (id: string, body: UpdateAutomation) =>
    sdk.client.fetch<SavedAutomationResponse>(path(id), { method: "POST", body }),
  delete: (id: string) => sdk.client.fetch<{ id: string; deleted: true }>(path(id), { method: "DELETE" }),
  sendTest: (id: string) =>
    sdk.client.fetch<TestAutomationResponse>(`${path(id)}/send-test`, { method: "POST" }),
  deliveries: (id: string, query: ListDeliveriesQuery) =>
    sdk.client.fetch<ListDeliveriesResponse>(`${path(id)}/deliveries`, { query }),
  retryDelivery: (id: string, deliveryId: string) =>
    sdk.client.fetch<DeliveryResponse>(
      `${path(id)}/deliveries/${encodeURIComponent(deliveryId)}/retry`,
      { method: "POST" }
    ),
  rotateSecret: (id: string, actionId: string) =>
    sdk.client.fetch<RotateSecretResponse>(
      `${path(id)}/actions/${encodeURIComponent(actionId)}/rotate-secret`,
      { method: "POST" }
    ),
}
