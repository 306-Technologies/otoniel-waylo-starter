const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
}

export const MAX_DESCRIPTION = 64 * 1024

const BLOCK_ENDS = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "tr", "blockquote"])

function decodeEntity(entity: string, code: string): string {
  const lower = code.toLowerCase()
  const point = lower.startsWith("#x") ? parseInt(lower.slice(2), 16) : lower.startsWith("#") ? parseInt(lower.slice(1), 10) : null
  if (point === null) {
    return ENTITIES[lower] ?? entity
  }
  return point <= 0x10ffff ? String.fromCodePoint(point) : entity
}

// One pass over the input; a regex chain here was quadratic on hostile text.
export function htmlToText(html: string): string {
  if (html.length > MAX_DESCRIPTION) {
    throw new ValueError("The description is longer than 64 KB")
  }
  let text = ""
  let skipping: string | null = null
  let index = 0
  while (index < html.length) {
    if (html[index] !== "<") {
      if (!skipping) {
        text += html[index]
      }
      index += 1
      continue
    }
    const end = html.indexOf(">", index)
    if (end === -1) {
      if (!skipping) {
        text += html.slice(index)
      }
      break
    }
    const tag = html.slice(index + 1, end).trim().toLowerCase()
    const closing = tag.startsWith("/")
    const name = (closing ? tag.slice(1) : tag).split(/[\s/]/, 1)[0]
    if (skipping) {
      if (closing && name === skipping) {
        skipping = null
      }
    } else if (!closing && (name === "script" || name === "style")) {
      skipping = name
    } else if (!closing && name === "li") {
      text += "\n- "
    } else if (name === "br") {
      text += "\n"
    } else if (closing && BLOCK_ENDS.has(name)) {
      text += "\n\n"
    }
    index = end + 1
  }
  return text
    .replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, decodeEntity)
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

const MAX_SHOWN = 100

export function shown(value: string): string {
  return value.length > MAX_SHOWN ? `${value.slice(0, MAX_SHOWN)}…` : value
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export class ValueError extends Error {}

export function parseAmount(value: string, column: string): number | null {
  if (!value) {
    return null
  }
  if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(value)) {
    throw new ValueError(`${column} is not a number: "${shown(value)}"`)
  }
  const amount = Number(value)
  if (amount < 0) {
    throw new ValueError(`${column} can't be negative: "${shown(value)}"`)
  }
  return amount
}

export function parseInteger(value: string, column: string): number | null {
  if (!value) {
    return null
  }
  if (!/^-?\d+(\.0+)?$/.test(value)) {
    throw new ValueError(`${column} is not a whole number: "${shown(value)}"`)
  }
  return Math.max(0, Math.trunc(Number(value)))
}

export function isTrue(value: string): boolean {
  return ["true", "1", "yes", "y"].includes(value.toLowerCase())
}

// WooCommerce escapes a comma inside one value as "\,".
export function splitEscaped(value: string, separator = ","): string[] {
  const items: string[] = []
  let current = ""
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === "\\" && value[index + 1] === separator) {
      current += separator
      index += 1
    } else if (value[index] === separator) {
      items.push(current)
      current = ""
    } else {
      current += value[index]
    }
  }
  items.push(current)
  return items.map((item) => item.trim()).filter(Boolean)
}

const GRAMS_PER = new Map<string, number>([
  ["g", 1],
  ["gram", 1],
  ["kg", 1000],
  ["kilogram", 1000],
  ["lb", 453.592],
  ["lbs", 453.592],
  ["pound", 453.592],
  ["oz", 28.3495],
  ["ounce", 28.3495],
])

// Null when the unit is unknown: a weight in an unknown unit would be wrong, not just imprecise.
export function toGrams(amount: number | null, unit: string): number | null {
  const factor = GRAMS_PER.get(unit.trim().toLowerCase())
  return amount === null || factor === undefined ? null : Math.round(amount * factor * 100) / 100
}

// Shopify and Wix give the price buyers pay plus a higher "compare at" price when on sale. The regular price is
// imported; the sale isn't (ADR 0022).
export function fromCompareAt(price: number, compareAt: number | null): { price: number; sale_price: number | null } {
  return compareAt !== null && compareAt > price ? { price: compareAt, sale_price: price } : { price, sale_price: null }
}

export const UNKNOWN_WEIGHT_UNIT = "Weights weren't imported: the export doesn't say their unit"

export function splitList(value: string, separator = ","): string[] {
  return value
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean)
}
