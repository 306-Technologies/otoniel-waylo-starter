import { registerOtel } from "@medusajs/medusa"
import { resourceFromAttributes } from "@medusajs/framework/opentelemetry/resources"
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http"
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http"
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http"
import { BatchLogRecordProcessor } from "@opentelemetry/sdk-logs"
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics"
import { telemetryAttributes } from "./src/observability/resource"

// Exports traces, metrics and logs over OTLP/HTTP to OTEL_EXPORTER_OTLP_ENDPOINT. Off when it isn't set.
export function register() {
  if (!process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return
  }
  const attributes = telemetryAttributes(process.env)
  registerOtel({
    serviceName: attributes["service.name"],
    resource: resourceFromAttributes(attributes),
    exporter: new OTLPTraceExporter(),
    metricReader: new PeriodicExportingMetricReader({ exporter: new OTLPMetricExporter() }),
    logRecordProcessors: [new BatchLogRecordProcessor({ exporter: new OTLPLogExporter() })],
    instrument: {
      http: { allowedQueryParams: ["limit", "offset", "order", "region_id"] },
      workflows: true,
      query: true,
      db: true,
    },
  })
}
