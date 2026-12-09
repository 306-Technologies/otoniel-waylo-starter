export type SourceEntityType = "product" | "variant" | "customer_group"

export type SyncStatus = "created" | "updated" | "unchanged" | "failed"

export type SyncError = { code: string; message: string }

export type SyncOutcome<Extra extends object = object> = {
  status: Exclude<SyncStatus, "failed">
  id: string
} & Extra

export type SyncItemResult<Extra extends object = object> =
  | (SyncOutcome<Extra> & { source_id: string; error: null })
  | { source_id: string; status: "failed"; id: null; error: SyncError }

export type SyncSummary = Record<SyncStatus, number>

export type SyncBatchResult<Extra extends object = object> = {
  source_system: string
  results: SyncItemResult<Extra>[]
  summary: SyncSummary
}

export type SourceReferenceInput = {
  entity_type: SourceEntityType
  source_system: string
  source_id: string
  entity_id: string
  content_hash: string
}
