import path from "path"
import { fileURLToPath } from "url"

import { postgresAdapter } from "@payloadcms/db-postgres"
import { lexicalEditor } from "@payloadcms/richtext-lexical"
import { PHASE_PRODUCTION_BUILD } from "next/constants"
import { buildConfig } from "payload"
import sharp from "sharp"

import { CatalogCategories } from "./payload/collections/catalog-categories"
import { CatalogCollections } from "./payload/collections/catalog-collections"
import { CatalogProducts } from "./payload/collections/catalog-products"
import { Media } from "./payload/collections/media"
import { Pages } from "./payload/collections/pages"
import { Users } from "./payload/collections/users"
import { withStaffOnlyDefaults } from "./payload/default-access"
import { SignInPanel } from "./payload/globals/sign-in-panel"
import { Theme } from "./payload/globals/theme"
import { pagesLivePreview } from "./payload/preview"
import { mediaStorage } from "./payload/storage"

const dirname = path.dirname(fileURLToPath(import.meta.url))
const serverURL = process.env.PAYLOAD_SERVER_URL
const isProductionRuntime =
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== PHASE_PRODUCTION_BUILD

if (isProductionRuntime) {
  if ((process.env.PAYLOAD_SECRET ?? "").length < 32) {
    throw new Error("PAYLOAD_SECRET must be at least 32 characters.")
  }
  if (!process.env.PAYLOAD_DATABASE_URL) {
    throw new Error("PAYLOAD_DATABASE_URL is not set.")
  }
  if (!serverURL) {
    throw new Error("PAYLOAD_SERVER_URL is not set.")
  }
}

const livePreview = pagesLivePreview({
  env: process.env,
  production: isProductionRuntime,
})

// buildConfig adds Payload's own collections; withStaffOnlyDefaults then closes them to every
// API-key role and to anonymous callers.
export default buildConfig({
  serverURL,
  csrf: serverURL ? [serverURL] : [],
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: " - Waylo Commerce CMS",
    },
    importMap: {
      baseDir: dirname,
    },
    // Off unless CMS_PREVIEW_SECRET and STOREFRONT_URL are set (docs/specs/content, "Preview").
    livePreview: livePreview && { collections: [Pages.slug], ...livePreview },
  },
  collections: [
    Users,
    Pages,
    Media,
    CatalogProducts,
    CatalogCategories,
    CatalogCollections,
  ],
  globals: [Theme, SignInPanel],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET ?? "",
  db: postgresAdapter({
    pool: {
      connectionString: process.env.PAYLOAD_DATABASE_URL,
    },
    schemaName: "payload",
    migrationDir: path.resolve(dirname, "payload/migrations"),
  }),
  // ADR 0019: on from the start so a new language is configuration, not a migration. Only fields
  // marked `localized` change; pages and the theme aren't localised yet.
  localization: {
    locales: [{ code: "en", label: "English" }],
    defaultLocale: "en",
    fallback: true,
  },
  graphQL: {
    disable: true,
  },
  typescript: {
    outputFile: path.resolve(dirname, "payload/payload-types.ts"),
  },
  sharp,
  upload: {
    // Caps every upload, so an editor can't exhaust memory, disk or the bucket.
    limits: { fileSize: 10 * 1024 * 1024 },
  },
  plugins: [
    mediaStorage({ env: process.env, production: isProductionRuntime }),
  ],
  telemetry: false,
}).then(withStaffOnlyDefaults)
