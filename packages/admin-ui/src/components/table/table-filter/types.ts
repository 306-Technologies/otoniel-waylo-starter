export type FilterOption = {
  label: string
  value: string
}

export type SelectFilterDef = {
  key: string
  label: string
  type: "select"
  options: FilterOption[]
  multiple?: boolean
}

export type DateFilterDef = {
  key: string
  label: string
  type: "date"
}

export type FilterDef = SelectFilterDef | DateFilterDef

export type TableFilterProps = {
  filters: FilterDef[]
  prefix?: string
}

export type ActiveFilter = FilterDef & {
  openOnMount: boolean
}

export type DateComparisonOperator = {
  $gte?: string
  $lte?: string
  $gt?: string
  $lt?: string
}
