import type { HttpTypes } from "@medusajs/types"

import {
  findCellRenderer,
  getColumnRenderType,
  registerCellRenderer,
  type CellRenderer,
} from "./registry"
import {
  AddressRenderer,
  BadgesRenderer,
  CountRenderer,
  CountryCodeRenderer,
  ImageRenderer,
  NameRenderer,
  ProductInfoRenderer,
} from "./relation-renderers"
import { StatusRenderer } from "./status-renderers"
import {
  BooleanRenderer,
  CurrencyRenderer,
  DateRenderer,
  DateTimeRenderer,
  DisplayIdRenderer,
  MonoRenderer,
  TextRenderer,
} from "./value-renderers"

const BUILT_IN_RENDERERS: Record<string, CellRenderer> = {
  text: TextRenderer,
  number: TextRenderer,
  email: TextRenderer,
  phone: TextRenderer,
  url: TextRenderer,
  json: TextRenderer,
  handle: TextRenderer,
  id: MonoRenderer,
  date: DateRenderer,
  datetime: DateTimeRenderer,
  timestamp: DateTimeRenderer,
  boolean: BooleanRenderer,
  currency: CurrencyRenderer,
  total: CurrencyRenderer,
  status: StatusRenderer,
  display_id: DisplayIdRenderer,
  count: CountRenderer,
  badges: BadgesRenderer,
  name: NameRenderer,
  address: AddressRenderer,
  country_code: CountryCodeRenderer,
  product_info: ProductInfoRenderer,
  image: ImageRenderer,
}

Object.entries(BUILT_IN_RENDERERS).forEach(([type, renderer]) =>
  registerCellRenderer(type, renderer)
)

const DATA_TYPE_RENDERERS: Record<string, CellRenderer> = {
  date: DateTimeRenderer,
  boolean: BooleanRenderer,
  enum: StatusRenderer,
  currency: CurrencyRenderer,
}

/** Renderer for a column: its render mode, then its data type, then text. */
export const getCellRenderer = (column: HttpTypes.AdminColumn): CellRenderer =>
  findCellRenderer(getColumnRenderType(column)) ??
  DATA_TYPE_RENDERERS[column.data_type] ??
  TextRenderer

export { getColumnValue, registerCellRenderer } from "./registry"
export type { CellRenderer } from "./registry"
