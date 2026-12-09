import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import type { Automation, AutomationAction } from "@waylo-commerce/types"
import { publicActionConfig } from "../../automation/actions"
import type { AutomationActionType, AutomationConditions, StoredActionConfig } from "../../automation/types"

// `actions.secret` is deliberately absent: secrets leave only through the
// create and rotate responses.
export const automationFields = [
  "id",
  "name",
  "description",
  "event",
  "is_active",
  "paused_at",
  "paused_reason",
  "conditions",
  "created_at",
  "updated_at",
  "actions.id",
  "actions.type",
  "actions.config",
  "actions.position",
]

type AutomationRow = {
  id: string
  name: string
  description: string | null
  event: string
  is_active: boolean
  paused_at: Date | string | null
  paused_reason: string | null
  conditions: AutomationConditions | null
  created_at: Date | string
  updated_at: Date | string
  actions: { id: string; type: AutomationActionType; config: StoredActionConfig; position: number }[] | null
}

const toAction = (row: NonNullable<AutomationRow["actions"]>[number]): AutomationAction => ({
  id: row.id,
  type: row.type,
  config: publicActionConfig(row.type, row.config),
})

const toAutomation = (row: AutomationRow): Automation => ({
  id: row.id,
  name: row.name,
  description: row.description,
  event: row.event,
  is_active: row.is_active,
  paused_at: row.paused_at ? new Date(row.paused_at).toISOString() : null,
  paused_reason: row.paused_reason,
  conditions: row.conditions,
  actions: [...(row.actions ?? [])].sort((a, b) => a.position - b.position).map(toAction),
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

export async function listAutomations(
  container: MedusaContainer,
  filters: { id?: string },
  pagination: { skip: number; take?: number; order?: Record<string, string> }
): Promise<{ automations: Automation[]; count: number }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "automation",
    fields: automationFields,
    filters,
    pagination: {
      skip: pagination.skip,
      take: pagination.take,
      order: pagination.order ?? { created_at: "DESC" },
    },
  })
  const rows: AutomationRow[] = data
  return { automations: rows.map(toAutomation), count: metadata?.count ?? rows.length }
}

export async function retrieveAutomation(container: MedusaContainer, id: string): Promise<Automation> {
  const {
    automations: [automation],
  } = await listAutomations(container, { id }, { skip: 0, take: 1 })
  if (!automation) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Automation with id ${id} was not found`)
  }
  return automation
}
