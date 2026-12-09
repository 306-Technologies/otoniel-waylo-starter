import { shown } from "./values"

const ABSOLUTE = /^https?:\/\//i

// Absolute URLs pass; paths (Magento, OpenCart) are joined to the old store's image address when there is one.
export function resolveImages(values: string[], base: string | null): { images: string[]; warnings: string[] } {
  const images: string[] = []
  const skipped: string[] = []
  for (const raw of values) {
    const value = raw.startsWith("//") ? `https:${raw}` : raw
    if (ABSOLUTE.test(value)) {
      images.push(value)
    } else if (base) {
      images.push(`${base.replace(/\/+$/, "")}/${value.replace(/^\/+/, "")}`)
    } else {
      skipped.push(value)
    }
  }
  const warnings = skipped.length
    ? [
        `${skipped.length} image path${skipped.length > 1 ? "s" : ""} skipped, such as "${shown(skipped[0])}": upload the file again with the old store's image address`,
      ]
    : []
  return { images: [...new Set(images)], warnings }
}
