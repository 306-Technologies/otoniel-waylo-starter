import { MedusaError } from "@medusajs/framework/utils"
import type { CsvFile, CsvRow, PlatformFormat, Mapping } from "./types"

const comparable = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "")

const columnsOf = (value: string | string[] | null): string[] =>
  value === null ? [] : Array.isArray(value) ? value : [value]

export function resolveMapping(
  format: PlatformFormat,
  headers: string[],
  requested: Mapping = {},
  options: { strict: boolean } = { strict: true },
): { mapping: Mapping; missing: string[] } {
  const fields = new Map(format.fields.map((field) => [field.key, field]))
  const known = new Set(headers)
  const chosen: Mapping = {}
  for (const [key, value] of Object.entries(requested)) {
    const field = fields.get(key)
    if (!field) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `${format.label} has no field "${key}"`)
    }
    const columns = columnsOf(value)
    if (columns.length > 1 && !field.multiple) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `${field.label} takes one column`)
    }
    const absent = columns.find((column) => !known.has(column))
    if (absent) {
      if (options.strict) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, `The file has no column named "${absent}"`)
      }
      continue
    }
    chosen[key] = value
  }

  const byComparableName = new Map<string, string>()
  for (const header of headers) {
    if (!byComparableName.has(comparable(header))) {
      byComparableName.set(comparable(header), header)
    }
  }
  const mapping: Mapping = {}
  for (const field of format.fields) {
    if (field.key in chosen) {
      mapping[field.key] = chosen[field.key]
      continue
    }
    const platformColumn = field.column && known.has(field.column) ? field.column : null
    if (field.multiple && field.matches && !platformColumn) {
      const matched = headers.filter((header) => field.matches?.test(header))
      if (matched.length) {
        mapping[field.key] = matched
        continue
      }
    }
    mapping[field.key] =
      platformColumn ??
      byComparableName.get(comparable(field.column ?? field.label)) ??
      byComparableName.get(comparable(field.key)) ??
      (field.matches ? headers.find((header) => field.matches?.test(header)) : undefined) ??
      null
  }

  return {
    mapping,
    missing: format.fields
      .filter((field) => field.required && !columnsOf(mapping[field.key]).length)
      .map(({ key }) => key),
  }
}

export function mapRows(file: CsvFile, mapping: Mapping, separator: Record<string, string> = {}): CsvRow[] {
  const positions = new Map(file.headers.map((header, index) => [header, index]))
  const fields = Object.entries(mapping).map(
    ([key, value]) => [key, columnsOf(value).flatMap((column) => positions.get(column) ?? [])] as const,
  )
  return file.rows.map(({ row, cells }) => ({
    row,
    values: Object.fromEntries(
      fields.map(([key, indexes]) => [
        key,
        indexes
          .map((index) => (cells[index] ?? "").trim())
          .filter(Boolean)
          .join(separator[key] ?? "|"),
      ]),
    ),
  }))
}
