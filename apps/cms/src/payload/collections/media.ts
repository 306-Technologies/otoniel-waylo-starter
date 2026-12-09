import { randomUUID } from "crypto"
import path from "path"
import { fileURLToPath } from "url"

import { APIError, type CollectionConfig } from "payload"

import { staffOnly } from "../access"
import { MEDIA_MIME_TYPES } from "../content-rules"

const dirname = path.dirname(fileURLToPath(import.meta.url))

const EXTENSIONS: Record<(typeof MEDIA_MIME_TYPES)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
}

/**
 * Images for storefront pages. Public from the moment of upload (ADR 0017): anyone can read
 * them from the media host and list them through the CMS REST API, so nothing private goes here.
 */
export const Media: CollectionConfig = {
  slug: "media",
  // Payload's duplicate endpoint fetches a `url` from the request body, like a file-less create.
  disableDuplicate: true,
  admin: {
    useAsTitle: "alt",
    description:
      "Every image here is public as soon as it is uploaded, even if no published page uses it. Don't upload anything private.",
  },
  access: {
    read: () => true,
    create: staffOnly,
    update: staffOnly,
    delete: staffOnly,
  },
  upload: {
    // Local disk in development. With S3 settings the storage plugin takes over.
    staticDir: path.resolve(dirname, "../../../media"),
    // No SVG: it can carry script, and the bucket serves files publicly.
    mimeTypes: [...MEDIA_MIME_TYPES],
    adminThumbnail: "thumbnail",
    // On by default, set here because the storefront relies on it: editors click the image to
    // set focalX/focalY, and the storefront centres every cover crop on that point.
    focalPoint: true,
    imageSizes: [
      { name: "thumbnail", width: 400 },
      { name: "card", width: 800 },
      { name: "hero", width: 1920 },
    ],
  },
  hooks: {
    beforeOperation: [
      // Random file names, so URLs don't reveal what the editor called the file.
      ({ args, operation, overrideAccess, req }) => {
        // Over REST, Payload also creates media from a `url` in the body, fetching it from the
        // server and keeping the caller's file name. Only uploaded files are accepted.
        if (operation === "create" && !overrideAccess && !req.file) {
          throw new APIError("Upload an image file.", 400)
        }
        // The storage plugin's `prefix` places the object in the bucket. It is set by config,
        // never by an editor over REST.
        if ("data" in args && args.data && typeof args.data === "object") {
          delete (args.data as { prefix?: unknown }).prefix
        }
        if ((operation === "create" || operation === "update") && req.file) {
          const extension =
            EXTENSIONS[req.file.mimetype as keyof typeof EXTENSIONS] ?? "bin"
          req.file.name = `${randomUUID()}.${extension}`
        }
      },
    ],
  },
  fields: [
    {
      name: "alt",
      label: "Alt text",
      type: "text",
      required: true,
      admin: {
        description:
          "Describes the image for screen readers and search engines.",
      },
    },
  ],
}
