import type { ImportPlatform } from "@waylo-commerce/types"

export type SourceVariant = {
  title: string
  sku: string | null
  barcode: string | null
  options: Record<string, string>
  price: number
  sale_price: number | null
  stock: number | null
  manage_inventory: boolean
  allow_backorder: boolean
  weight: number | null
}

export type SourceProduct = {
  handle: string
  title: string
  description: string | null
  status: "published" | "draft"
  options: { title: string; values: string[] }[]
  variants: SourceVariant[]
  images: string[]
  categories: string[][]
  tags: string[]
}

export type ParsedProduct =
  | { kind: "product"; rows: number[]; product: SourceProduct; warnings: string[] }
  | {
      kind: "skip" | "error"
      rows: number[]
      handle: string | null
      title: string | null
      reason: string
    }

export type CsvRow = { row: number; values: Record<string, string> }

export type CsvFile = { headers: string[]; rows: { row: number; cells: string[] }[] }

export type FormatField = {
  key: string
  label: string
  level: "product" | "variant"
  required: boolean
  multiple: boolean
  column: string | null
  description: string
  // Matches the column when its name varies, such as OpenCart's language suffix: `name(en-gb)`, `Name (bg)`.
  matches?: RegExp
}

export type ConvertContext = { imageBaseUrl: string | null; mapping: Mapping }

export type Mapping = Record<string, string | string[] | null>

export type PlatformFormat = {
  platform: ImportPlatform
  label: string
  fields: FormatField[]
  separators?: Record<string, string>
  convert: (rows: CsvRow[], context: ConvertContext) => ParsedProduct[]
}
