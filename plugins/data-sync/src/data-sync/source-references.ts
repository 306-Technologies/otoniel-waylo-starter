import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type DataSyncModuleService from "../modules/data-sync/service"
import { DATA_SYNC_MODULE } from "../modules/data-sync"
import type { SourceEntityType } from "./types"

export type StoredReference = {
  id: string
  entity_type: SourceEntityType
  source_system: string
  source_id: string
  entity_id: string
  content_hash: string
}

export const dataSyncService = (container: MedusaContainer) => container.resolve<DataSyncModuleService>(DATA_SYNC_MODULE)

export async function findSyncedVariantId(container: MedusaContainer, sourceSystem: string, sourceId: string): Promise<string> {
  const ref = (await findReferences(container, "variant", sourceSystem, [sourceId])).get(sourceId)
  if (!ref) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `No variant has source_id ${sourceId}. Sync its product first`)
  }
  return ref.entity_id
}

export async function findReferences(
  container: MedusaContainer,
  entityType: SourceEntityType,
  sourceSystem: string,
  sourceIds: string[],
): Promise<Map<string, StoredReference>> {
  if (!sourceIds.length) {
    return new Map()
  }
  const rows: StoredReference[] = await dataSyncService(container).listSourceReferences(
    { entity_type: entityType, source_system: sourceSystem, source_id: sourceIds },
    { select: ["id", "entity_type", "source_system", "source_id", "entity_id", "content_hash"] },
  )
  return new Map(rows.map((row) => [row.source_id, row]))
}
