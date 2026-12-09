import { defineConfig, loadEnv } from "@medusajs/framework/utils"
import { withWayloCommerce } from "@waylo-commerce/preset"
import { tenantLogger } from "./src/observability/tenant-logger"

loadEnv(process.env.NODE_ENV || "development", process.cwd())

const signingSecret = (name: "JWT_SECRET" | "COOKIE_SECRET") => {
  const value = process.env[name]

  if (process.env.NODE_ENV === "production" && (!value || value.length < 32)) {
    throw new Error(`${name} must be at least 32 characters in production`)
  }

  return value || "supersecret"
}

const jwtSecret = signingSecret("JWT_SECRET")
const cookieSecret = signingSecret("COOKIE_SECRET")

if (process.env.NODE_ENV === "production" && jwtSecret === cookieSecret) {
  throw new Error("JWT_SECRET and COOKIE_SECRET must be distinct")
}

const S3_ENV = [
  "S3_FILE_URL",
  "S3_ACCESS_KEY_ID",
  "S3_SECRET_ACCESS_KEY",
  "S3_REGION",
  "S3_BUCKET",
  "S3_ENDPOINT",
] as const

// Uploads go to S3-compatible storage when it is configured, local files otherwise.
const fileModules = () => {
  if (!process.env.S3_BUCKET) return []

  const missing = S3_ENV.filter((name) => !process.env[name])
  if (missing.length) {
    throw new Error(`S3 file storage needs ${missing.join(", ")}`)
  }

  return [
    {
      resolve: "@medusajs/medusa/file",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/file-s3",
            id: "s3",
            options: {
              file_url: process.env.S3_FILE_URL,
              access_key_id: process.env.S3_ACCESS_KEY_ID,
              secret_access_key: process.env.S3_SECRET_ACCESS_KEY,
              region: process.env.S3_REGION,
              bucket: process.env.S3_BUCKET,
              endpoint: process.env.S3_ENDPOINT,
              additional_client_config: { forcePathStyle: true },
            },
          },
        ],
      },
    },
  ]
}

// Per-process connection pool. Unset keeps Medusa's defaults, including its SSL handling; setting it replaces
// `databaseDriverOptions`, so the database URL must say `sslmode` itself.
const databasePool = () => {
  const max = Number(process.env.DATABASE_POOL_MAX)
  if (!max) return undefined

  return {
    pool: {
      min: Number(process.env.DATABASE_POOL_MIN) || 0,
      max,
      idleTimeoutMillis: 30_000,
    },
  }
}

module.exports = defineConfig(withWayloCommerce({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    databaseDriverOptions: databasePool(),
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret,
      cookieSecret,
    },
  },
  modules: fileModules(),
  logger: tenantLogger,
}))
