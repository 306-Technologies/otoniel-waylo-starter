export type TelemetryEnv = Partial<Record<"TENANT_ID" | "OTEL_SERVICE_NAME" | "MEDUSA_WORKER_MODE" | "NODE_ENV", string>>

// Every trace, metric and log carries the tenant, so one collector can serve many stores and filter by `tenant.id`.
export function telemetryAttributes(env: TelemetryEnv): Record<string, string> {
  const mode = env.MEDUSA_WORKER_MODE || "shared"
  return {
    "service.name": env.OTEL_SERVICE_NAME || (mode === "worker" ? "waylo-commerce-worker" : "waylo-commerce-server"),
    "service.namespace": "waylo-commerce",
    "deployment.environment.name": env.NODE_ENV || "development",
    "tenant.id": env.TENANT_ID || "unknown",
    "waylo.worker_mode": mode,
  }
}
