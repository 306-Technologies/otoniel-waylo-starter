import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

// The contract's own example page (docs/specs/content/page.v1.json).
export const contractExample = (): object => {
  const path = fileURLToPath(
    new URL(
      "../../../../../../docs/specs/content/page.v1.json",
      import.meta.url
    )
  )
  const schema: unknown = JSON.parse(readFileSync(path, "utf8"))
  const examples =
    typeof schema === "object" && schema !== null && "examples" in schema
      ? schema.examples
      : null
  const example: unknown = Array.isArray(examples) ? examples[0] : null
  if (typeof example !== "object" || example === null) {
    throw new Error("page.v1.json has no example")
  }
  return example
}

export const MEDIA_ORIGIN = "https://media.example.com"

export const image = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  url: `${MEDIA_ORIGIN}/a.jpg`,
  alt: "A warehouse",
  width: 2400,
  height: 1200,
  mimeType: "image/jpeg",
  sizes: {
    thumbnail: { url: `${MEDIA_ORIGIN}/a-400.jpg`, width: 400, height: 200 },
    card: { url: `${MEDIA_ORIGIN}/a-800.jpg`, width: 800, height: 400 },
    hero: { url: null, width: null, height: null },
  },
  ...overrides,
})

export const lexical = (...children: unknown[]) => ({
  root: { type: "root", children },
})

export const paragraph = (...children: unknown[]) => ({
  type: "paragraph",
  children,
})

export const textNode = (text: string, format = 0) => ({
  type: "text",
  text,
  format,
})

export const page = (
  layout: unknown[],
  overrides: Record<string, unknown> = {}
) => ({
  id: 7,
  title: "Spring sale",
  slug: "spring-sale",
  layout,
  seo: { title: null, description: null, image: null, noIndex: false },
  updatedAt: "2026-11-11T00:00:00.000Z",
  ...overrides,
})

export const common = (blockType: string, id = blockType) => ({
  id,
  blockType,
  blockName: null,
  anchorId: null,
  background: "default",
})
