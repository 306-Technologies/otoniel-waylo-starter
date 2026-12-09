import { MedusaError } from "@medusajs/framework/utils"
import type { StoreApiComponents } from "@waylo-commerce/types"

export type QuickOrderRowError = StoreApiComponents["schemas"]["QuickOrderRowError"]

export type QuickOrderRow = { row: number; sku: string; quantity: number }

export type MergedRow = { sku: string; quantity: number; rows: number[] }

export type ParsedCsv = { rows: QuickOrderRow[]; errors: QuickOrderRowError[] }

const DELIMITERS = [",", ";", "\t"]

function splitLine(line: string): string[] {
  const delimiter = DELIMITERS.find((candidate) => line.includes(candidate)) ?? ","
  const cells: string[] = []
  let cell = ""
  let quoted = false
  for (let index = 0; index < line.length; index++) {
    const char = line[index]
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') {
        cell += '"'
        index++
      } else if (char === '"') {
        quoted = false
      } else {
        cell += char
      }
    } else if (char === '"' && !cell.trim()) {
      quoted = true
      cell = ""
    } else if (char === delimiter) {
      cells.push(cell.trim())
      cell = ""
    } else {
      cell += char
    }
  }
  cells.push(cell.trim())
  return cells
}

function toQuantity(value: string | undefined): number | null {
  if (value === undefined || !/^-?\d+(\.\d+)?$/.test(value.trim())) {
    return null
  }
  return Number(value.trim())
}

export function parseQuickOrderCsv(csv: string, maxRows: number): ParsedCsv {
  const lines = csv.replace(/^﻿/, "").split(/\r\n|\n|\r/)
  const rows: QuickOrderRow[] = []
  const errors: QuickOrderRowError[] = []
  let seenFirst = false
  lines.forEach((line, index) => {
    if (!line.trim()) {
      return
    }
    const row = index + 1
    const [sku = "", quantityCell, ...rest] = splitLine(line)
    const quantity = toQuantity(quantityCell)
    const isHeader = !seenFirst && quantity === null
    seenFirst = true
    if (isHeader) {
      return
    }
    if (quantity === null || rest.some((cell) => cell !== "")) {
      errors.push({ row, sku: sku || null, quantity, reason: "invalid_row" })
      return
    }
    rows.push({ row, sku, quantity })
  })
  if (rows.length + errors.length > maxRows) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `The file has more than ${maxRows} rows`)
  }
  return { rows, errors }
}

// Rows with the same SKU become one line, so the cart gets one add per variant.
export function mergeQuickOrderRows(rows: QuickOrderRow[]): { merged: MergedRow[]; errors: QuickOrderRowError[] } {
  const bySku = new Map<string, MergedRow>()
  const errors: QuickOrderRowError[] = []
  for (const { row, sku: rawSku, quantity } of rows) {
    const sku = rawSku.trim()
    if (!sku) {
      errors.push({ row, sku: null, quantity, reason: "missing_sku" })
    } else if (!Number.isInteger(quantity) || quantity < 1) {
      errors.push({ row, sku, quantity, reason: "invalid_quantity" })
    } else {
      const line = bySku.get(sku)
      if (line) {
        line.quantity += quantity
        line.rows.push(row)
      } else {
        bySku.set(sku, { sku, quantity, rows: [row] })
      }
    }
  }
  return { merged: [...bySku.values()], errors }
}
