import type { InputConfigWithArrayModules } from "@medusajs/framework/types"

export type WorkerMode = "shared" | "server" | "worker"

export type RuntimeEnv = Readonly<Record<string, string | undefined>>

export type ModuleRegistration = NonNullable<InputConfigWithArrayModules["modules"]>[number]

const WORKER_MODES = ["shared", "server", "worker"] as const

const isWorkerMode = (value: string): value is WorkerMode =>
  WORKER_MODES.some((mode) => mode === value)

export function workerModeFrom(env: RuntimeEnv): WorkerMode {
  const value = env.MEDUSA_WORKER_MODE
  if (value === undefined || value === "") return "shared"
  if (!isWorkerMode(value)) {
    throw new Error(
      `MEDUSA_WORKER_MODE must be one of ${WORKER_MODES.join(", ")} (got "${value}")`
    )
  }
  return value
}

export function tenantFrom(env: RuntimeEnv): string {
  const tenant = env.TENANT_ID
  if (!tenant) {
    if (env.NODE_ENV === "production") {
      throw new Error("TENANT_ID must be set in production")
    }
    return "default"
  }
  if (!/^[A-Za-z0-9_-]+$/.test(tenant)) {
    throw new Error("TENANT_ID may only contain letters, digits, - and _")
  }
  return tenant
}

function eventAttempts(env: RuntimeEnv): number {
  const attempts = Number(env.EVENTS_JOB_ATTEMPTS ?? 3)
  if (!Number.isInteger(attempts) || attempts < 1) {
    throw new Error("EVENTS_JOB_ATTEMPTS must be a positive integer")
  }
  return attempts
}

// Medusa's in-memory defaults can't be shared between a server and a worker.
// Queue names, lock namespace and cache prefix carry the tenant, but the workflow
// engine also writes unprefixed keys, so each tenant needs its own Redis.
export function runtimeModules(env: RuntimeEnv): ModuleRegistration[] {
  const redisUrl = env.REDIS_URL
  if (!redisUrl) return []

  const tenant = tenantFrom(env)

  return [
    {
      resolve: "@medusajs/medusa/event-bus-redis",
      options: {
        redisUrl,
        queueName: `${tenant}-events`,
        jobOptions: {
          attempts: eventAttempts(env),
          backoff: { type: "exponential", delay: 1000 },
          removeOnComplete: true,
        },
      },
    },
    {
      resolve: "@medusajs/medusa/workflow-engine-redis",
      options: {
        redis: {
          redisUrl,
          queueName: `${tenant}-workflows`,
          jobQueueName: `${tenant}-workflow-jobs`,
        },
      },
    },
    {
      resolve: "@medusajs/medusa/locking",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/locking-redis",
            id: "locking-redis",
            is_default: true,
            options: { redisUrl, namespace: `${tenant}:lock:` },
          },
        ],
      },
    },
    {
      resolve: "@medusajs/medusa/caching",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/caching-redis",
            id: "caching-redis",
            is_default: true,
            options: { redisUrl, prefix: `${tenant}:cache:` },
          },
        ],
      },
    },
  ]
}
