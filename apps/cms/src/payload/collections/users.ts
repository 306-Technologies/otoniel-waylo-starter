import { Forbidden, type CollectionConfig } from "payload"

import {
  ROLES,
  isAdmin,
  isAdminField,
  isAdminRequest,
  isStaffRequest,
} from "../access"

const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  admin: "Admin (manages users and API keys)",
  editor: "Editor (edits pages, media and the theme)",
  preview: "Preview (API key only: the storefront's draft preview key)",
  sync: "Sync (API key only: Waylo Commerce writes the synced catalog)",
  storefront: "Storefront (API key only: the storefront reads the synced catalog)",
}

export const Users: CollectionConfig = {
  slug: "users",
  auth: {
    useAPIKey: true,
    cookies: {
      secure: process.env.NODE_ENV === "production",
    },
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "role", "updatedAt"],
  },
  access: {
    // The admin panel is for people. API-key roles are for server-to-server calls only.
    admin: ({ req }) => isStaffRequest(req),
    create: isAdmin,
    read: ({ req }) => {
      if (!req.user) return false
      if (isAdminRequest(req)) return true
      return { id: { equals: req.user.id } }
    },
    update: isAdmin,
    delete: isAdmin,
    unlock: isAdmin,
  },
  hooks: {
    beforeChange: [
      // Closes Payload's open first-user signup unless an operator opts in for the bootstrap,
      // and makes the first user an admin so someone can manage the others.
      async ({ data, operation, req }) => {
        if (operation !== "create" || req.user) return data
        if (process.env.PAYLOAD_ALLOW_FIRST_USER !== "true") {
          throw new Forbidden(req.t)
        }
        const { totalDocs } = await req.payload.count({
          collection: "users",
          req,
        })
        return totalDocs === 0 ? { ...data, role: "admin" } : data
      },
    ],
  },
  fields: [
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "editor",
      options: ROLES.map((value) => ({ value, label: ROLE_LABELS[value] })),
      access: {
        create: isAdminField,
        update: isAdminField,
      },
      admin: {
        position: "sidebar",
        description:
          "Only admins change roles. Give each API key (preview, sync, storefront) its own user with that role.",
      },
    },
    // Overrides Payload's API key access (by default anyone with admin panel access), so only
    // admins create, change or remove keys. Payload merges this into its own apiKey,
    // enableAPIKey and apiKeyIndex fields and never returns the key on reads.
    {
      name: "apiKey",
      type: "text",
      access: {
        create: isAdminField,
        update: isAdminField,
      },
    },
  ],
}
