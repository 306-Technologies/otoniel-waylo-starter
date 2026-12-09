export type TypesenseProviderOptions = {
  url: string
  api_key: string
  collection_prefix: string
}

export type TypesenseFieldType = "string" | "string[]" | "int64" | "int64[]" | "float" | "float[]" | "bool" | "bool[]"

export type TypesenseField = {
  name: string
  type: TypesenseFieldType
  optional: true
  facet?: boolean
  sort?: boolean
  index?: boolean
}

export type TypesenseCollectionSchema = {
  name: string
  fields: TypesenseField[]
} & Record<string, unknown>

export type TypesenseCollection = {
  name: string
  num_documents: number
  created_at?: number
}

export type TypesenseImportLine = { success: boolean; error?: string }

export type TypesenseSearchParams = { collection: string } & Record<string, unknown>

export type FieldKind = "keyword" | "text" | "integer" | "float" | "boolean" | "date"

export type FieldPlan = {
  kind: FieldKind
  array: boolean
  searchable: boolean
  weight: number
  filterable: boolean
  sortable: boolean
  facetable: boolean
  retrievable: boolean
}

export type IndexPlan = Map<string, FieldPlan>
