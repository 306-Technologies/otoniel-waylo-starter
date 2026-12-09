import { s3Storage } from "@payloadcms/storage-s3"
import type { Plugin } from "payload"

// The same names apps/api uses. Leave S3_BUCKET empty in development to keep media on local disk.
// S3_ENDPOINT is optional: leave it empty for AWS S3, set it for other S3-compatible storage.
export const S3_ENV = [
  "S3_BUCKET",
  "S3_FILE_URL",
  "S3_REGION",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
] as const

/**
 * Media storage: S3-compatible object storage when configured, local disk otherwise.
 * Production refuses to start without it, like PAYLOAD_SECRET. Files are served from the
 * bucket's public URL (S3_FILE_URL), never through the CMS.
 */
export const mediaStorage = ({
  env,
  production,
}: {
  env: NodeJS.ProcessEnv
  production: boolean
}): Plugin => {
  const enabled = production || Boolean(env.S3_BUCKET)
  if (enabled) {
    const missing = S3_ENV.filter((name) => !env[name])
    if (missing.length) {
      throw new Error(`Media storage needs ${missing.join(", ")}.`)
    }
    if (production && !env.S3_FILE_URL?.startsWith("https://")) {
      throw new Error("S3_FILE_URL must be an https:// URL.")
    }
  }

  const fileURL = (env.S3_FILE_URL ?? "").replace(/\/+$/, "")

  return s3Storage({
    enabled,
    // Same schema whether or not storage is on, so migrations match every environment.
    alwaysInsertFields: true,
    bucket: env.S3_BUCKET ?? "",
    config: {
      endpoint: env.S3_ENDPOINT || undefined,
      region: env.S3_REGION,
      // Most S3-compatible services need path-style URLs; AWS S3 uses virtual-hosted ones.
      forcePathStyle: Boolean(env.S3_ENDPOINT),
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID ?? "",
        secretAccessKey: env.S3_SECRET_ACCESS_KEY ?? "",
      },
    },
    collections: {
      media: {
        disablePayloadAccessControl: true,
        generateFileURL: ({ filename, prefix }) =>
          [fileURL, prefix, encodeURIComponent(filename)]
            .filter(Boolean)
            .join("/"),
      },
    },
  })
}
