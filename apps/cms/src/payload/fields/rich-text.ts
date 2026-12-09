import {
  BlockquoteFeature,
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineCodeFeature,
  InlineToolbarFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  StrikethroughFeature,
  UnderlineFeature,
  UnorderedListFeature,
  lexicalEditor,
} from "@payloadcms/richtext-lexical"
import type {
  Field,
  FieldAffectingData,
  RichTextField,
  TextFieldSingleValidation,
} from "payload"
import { richText as defaultRichTextValidate } from "payload/shared"

import { validateHref } from "../content-rules"

/**
 * The editor for rich text in blocks: exactly the node set in the content contract.
 * Headings h2 to h4, bullet and numbered lists, quote, inline marks, and links to
 * allowlisted URLs only (no internal document links).
 */
export const blockEditor = lexicalEditor({
  features: () => [
    ParagraphFeature(),
    HeadingFeature({ enabledHeadingSizes: ["h2", "h3", "h4"] }),
    UnorderedListFeature(),
    OrderedListFeature(),
    BlockquoteFeature(),
    BoldFeature(),
    ItalicFeature(),
    UnderlineFeature(),
    StrikethroughFeature(),
    InlineCodeFeature(),
    LinkFeature({
      enabledCollections: [],
      fields: ({ defaultFields }) =>
        defaultFields.map((field): Field | FieldAffectingData =>
          field.name === "url" && field.type === "text" && !field.hasMany
            ? {
                ...field,
                // Payload's hook URL-encodes values it doesn't recognise, which would break
                // `/path` links. The allowlist below is stricter, so the hook isn't needed.
                hooks: {},
                validate: ((value) =>
                  validateHref(value)) as TextFieldSingleValidation,
              }
            : field,
        ),
    }),
    FixedToolbarFeature(),
    InlineToolbarFeature(),
  ],
})

type LexicalNode = {
  type?: unknown
  tag?: unknown
  listType?: unknown
  fields?: { url?: unknown; linkType?: unknown }
  children?: unknown
}

// Checks a Lexical document written over REST, which skips the editor's settings.
// The storefront renderer is still the XSS control; this keeps bad content out of the CMS.
export const findRichTextProblem = (value: unknown): string | null => {
  const root = (value as { root?: LexicalNode } | null)?.root
  if (!root) return null

  const visit = (node: LexicalNode): string | null => {
    if (
      node.type === "heading" &&
      !["h2", "h3", "h4"].includes(String(node.tag))
    ) {
      return "Headings must be h2, h3 or h4."
    }
    if (
      node.type === "list" &&
      !["bullet", "number"].includes(String(node.listType))
    ) {
      return "Lists must be bulleted or numbered."
    }
    if (node.type === "link" || node.type === "autolink") {
      if (node.fields?.linkType === "internal") {
        return "Links to CMS documents aren't supported. Use a storefront path."
      }
      const result = validateHref(node.fields?.url)
      if (result !== true) return result
    }
    if (Array.isArray(node.children)) {
      for (const child of node.children as LexicalNode[]) {
        const problem = visit(child)
        if (problem) return problem
      }
    }
    return null
  }

  return visit(root)
}

export const blockRichTextField = (
  field: Omit<RichTextField, "type" | "editor">,
): RichTextField => ({
  ...field,
  type: "richText",
  editor: blockEditor,
  validate: async (value, options) => {
    const problem = findRichTextProblem(value)
    if (problem) return problem
    return defaultRichTextValidate(value, options)
  },
})
