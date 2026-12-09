import type { MedusaContainer } from "@medusajs/framework/types"
import type { AutomationDelivery, AutomationDeliveryAttempt, AutomationDeliveryStatus } from "@waylo-commerce/types"
import { AUTOMATION_MODULE } from "../../modules/automation"
import type AutomationModuleService from "../../modules/automation/service"

type DeliveryRow = Awaited<ReturnType<AutomationModuleService["listAutomationDeliveries"]>>[number]
type AttemptRow = Awaited<ReturnType<AutomationModuleService["listAutomationDeliveryAttempts"]>>[number]

const iso = (value: Date | string | null): string | null => (value ? new Date(value).toISOString() : null)

const toAttempt = (row: AttemptRow): AutomationDeliveryAttempt => ({
  attempt: row.attempt,
  ok: row.ok,
  response_status: row.response_status,
  error: row.error,
  attempted_at: new Date(row.attempted_at).toISOString(),
})

const toDelivery = (row: DeliveryRow, attempts: AttemptRow[]): AutomationDelivery => ({
  id: row.id,
  automation_id: row.automation_id,
  action_id: row.action_id,
  action_type: row.action_type,
  event_name: row.event_name,
  event_id: row.event_id,
  status: row.status,
  attempts: row.attempts,
  is_test: row.is_test,
  payload: row.payload,
  next_attempt_at: iso(row.next_attempt_at),
  last_attempt_at: iso(row.last_attempt_at),
  response_status: row.response_status,
  last_error: row.last_error,
  attempt_log: attempts.map(toAttempt),
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

export async function listAutomationDeliveries(
  container: MedusaContainer,
  filters: { automation_id: string; id?: string[]; status?: AutomationDeliveryStatus[] },
  pagination: { skip: number; take?: number }
): Promise<{ deliveries: AutomationDelivery[]; count: number }> {
  const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
  const [rows, count] = await service.listAndCountAutomationDeliveries(
    {
      automation_id: filters.automation_id,
      ...(filters.id ? { id: filters.id } : {}),
      ...(filters.status?.length ? { status: filters.status } : {}),
    },
    { skip: pagination.skip, take: pagination.take, order: { created_at: "DESC" } }
  )
  const attempts = rows.length
    ? await service.listAutomationDeliveryAttempts(
        { delivery_id: rows.map((row) => row.id) },
        { order: { attempted_at: "ASC" } }
      )
    : []
  const byDelivery = new Map<string, AttemptRow[]>()
  for (const attempt of attempts) {
    byDelivery.set(attempt.delivery_id, [...(byDelivery.get(attempt.delivery_id) ?? []), attempt])
  }
  return { deliveries: rows.map((row) => toDelivery(row, byDelivery.get(row.id) ?? [])), count }
}
