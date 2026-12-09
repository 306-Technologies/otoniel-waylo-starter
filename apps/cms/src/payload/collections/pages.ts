import type { CollectionAfterReadHook, CollectionConfig } from "payload"

import {
  canReadDrafts,
  canReadDraftsRequest,
  isStaffRequest,
  staffOnly,
} from "../access"
import { PAGE_BLOCKS } from "../blocks"
import { findDuplicateAnchor } from "../blocks/shared"
import { SLUG_MAX_LENGTH, validateSlug } from "../content-rules"
import { alwaysArray, isEmptyLink } from "../fields/link"

// Optional single links (productRail.viewAll) are groups in Payload; the contract wants null
// when they are empty. Runs after the field hooks, for every reader except staff: the admin edit
// view builds its form from staff reads (and from the REST response to a save), and a null group
// crashes it.
const emptyLinksToNull: CollectionAfterReadHook = ({ doc, req }) => {
  if (isStaffRequest(req)) return doc
  if (Array.isArray(doc.layout)) {
    for (const block of doc.layout as Record<string, unknown>[]) {
      if (block?.blockType === "productRail" && isEmptyLink(block.viewAll)) {
        block.viewAll = null
      }
      if (block?.blockType === "signUp" && isEmptyLink(block.signInLink)) {
        block.signInLink = null
      }
      if (block?.blockType === "faq" && isEmptyLink(block.contactLink)) {
        block.contactLink = null
      }
    }
  }
  return doc
}

/**
 * Storefront pages built from blocks. The shape is the content contract
 * (docs/specs/content/page.v1.json); the slug `home` is the storefront's home page.
 */
export const Pages: CollectionConfig = {
  slug: "pages",
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "slug", "_status", "updatedAt"],
  },
  versions: {
    drafts: true,
  },
  trash: false,
  hooks: {
    afterRead: [emptyLinksToNull],
  },
  access: {
    // Everyone else (anonymous, sync and storefront keys) only ever sees published pages.
    // Drafts need staff or the read-only preview user.
    read: ({ req }) =>
      canReadDraftsRequest(req) ? true : { _status: { equals: "published" } },
    readVersions: canReadDrafts,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
    },
    {
      name: "slug",
      type: "text",
      required: true,
      unique: true,
      index: true,
      maxLength: SLUG_MAX_LENGTH,
      validate: (value: string | null | undefined) => validateSlug(value),
      admin: {
        position: "sidebar",
        description:
          "Lowercase words joined by hyphens. home is the storefront's home page; any other slug is /<country>/<slug>.",
      },
    },
    {
      name: "layout",
      type: "blocks",
      blocks: PAGE_BLOCKS,
      hooks: { afterRead: [alwaysArray] },
      validate: (value: unknown) => {
        const duplicate = findDuplicateAnchor(value)
        return duplicate
          ? `Anchor ID "${duplicate}" is used by more than one block on this page.`
          : true
      },
    },
    {
      name: "seo",
      label: "SEO",
      type: "group",
      fields: [
        {
          name: "title",
          type: "text",
          maxLength: 70,
          admin: { description: "Leave empty to use the page title." },
        },
        { name: "description", type: "textarea", maxLength: 160 },
        { name: "image", type: "upload", relationTo: "media" },
        {
          name: "noIndex",
          label: "Hide from search engines",
          type: "checkbox",
          required: true,
          defaultValue: false,
        },
      ],
    },
  ],
}
