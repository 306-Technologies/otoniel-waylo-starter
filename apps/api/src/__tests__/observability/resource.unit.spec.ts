import { telemetryAttributes } from "../../observability/resource"

describe("telemetryAttributes", () => {
  it("tags the server with the tenant", () => {
    expect(telemetryAttributes({ TENANT_ID: "acme", MEDUSA_WORKER_MODE: "server", NODE_ENV: "production" })).toEqual({
      "service.name": "waylo-commerce-server",
      "service.namespace": "waylo-commerce",
      "deployment.environment.name": "production",
      "tenant.id": "acme",
      "waylo.worker_mode": "server",
    })
  })

  it("names the worker apart and lets the service name be overridden", () => {
    expect(telemetryAttributes({ MEDUSA_WORKER_MODE: "worker" })["service.name"]).toBe("waylo-commerce-worker")
    expect(telemetryAttributes({ OTEL_SERVICE_NAME: "custom" })["service.name"]).toBe("custom")
    expect(telemetryAttributes({})["tenant.id"]).toBe("unknown")
  })
})
