import { MedusaError } from "@medusajs/framework/utils"
import { parse } from "csv-parse/sync"
import type { CsvFile } from "./types"

export const MAX_FILE_BYTES = 20 * 1024 * 1024
export const MAX_COLUMNS = 500
export const MAX_ROWS = 100_000
export const MAX_ROW_CHARACTERS = 1024 * 1024
const MAX_HEADER_CHARACTERS = 256

const invalid = (message: string) => new MedusaError(MedusaError.Types.INVALID_DATA, message)

function labelHeaders(header: string[]): string[] {
  const named = new Set(header.map((raw) => raw.trim().slice(0, MAX_HEADER_CHARACTERS)).filter(Boolean))
  const used = new Set<string>()
  return header.map((raw, index) => {
    const name = raw.trim().slice(0, MAX_HEADER_CHARACTERS)
    const base = name || `Column ${index + 1}`
    let label = base
    for (let count = 2; used.has(label) || (label !== name && named.has(label)); count += 1) {
      label = `${base} (${count})`
    }
    used.add(label)
    return label
  })
}

export function readCsv(bytes: Buffer): CsvFile {
  if (bytes.byteLength > MAX_FILE_BYTES) {
    throw invalid("The file is larger than 20 MB")
  }
  let text: string
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    throw invalid("The file isn't UTF-8. Export it again, or save it as CSV UTF-8 from your spreadsheet app")
  }
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1)
  }

  let records: string[][]
  try {
    records = parse(text, {
      relax_column_count: true,
      max_record_size: MAX_ROW_CHARACTERS,
      to: MAX_ROWS + 2,
      on_record: (record: string[]) => {
        if (record.length > MAX_COLUMNS) {
          throw invalid(`a row has more than ${MAX_COLUMNS} columns`)
        }
        return record
      },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "unreadable CSV"
    throw invalid(`The file isn't valid CSV: ${message.slice(0, 200)}`)
  }

  const [header, ...body] = records
  if (!header) {
    throw invalid("The file is empty")
  }
  if (body.length > MAX_ROWS) {
    throw invalid(`The file has more than ${MAX_ROWS.toLocaleString("en")} rows; split it into smaller files`)
  }

  return {
    headers: labelHeaders(header),
    rows: body
      .map((cells, index) => ({ row: index + 2, cells }))
      .filter(({ cells }) => cells.some((cell) => cell.trim())),
  }
}
