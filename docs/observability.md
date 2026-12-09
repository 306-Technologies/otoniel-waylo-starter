# Observability

What a tenant's server, worker and storefront report, and where it goes. Runbooks that use it are in [runbooks/](runbooks/README.md).

## Signals
| Signal | Source | How |
|---|---|---|
| Traces | Server and worker | `apps/api/instrumentation.ts`: Medusa's `registerOtel` with HTTP, workflow, Query and database spans, exported over OTLP/HTTP |
| Metrics | Server and worker, and the collector | OpenTelemetry SDK metrics every 60 seconds, plus request rate, errors and latency per tenant and route that the collector derives from spans (`spanmetrics`) |
| Logs | Server and worker | Medusa's logger, JSON on stdout in production, and each record also sent over OTLP (`src/observability/tenant-logger.ts`) |
| Logs | Storefront | JSON lines on stdout. A refused Waylo AI key logs `event: "waylo_ai.key_rejected"` with `tenant_id` |

Every signal from the server and worker carries the resource attributes `tenant.id` (`TENANT_ID`), `service.name` (`waylo-commerce-server` or `-worker`), `service.namespace`, `deployment.environment.name` and `waylo.worker_mode`. Filter and group by `tenant.id`.

HTTP spans report only the `limit`, `offset`, `order` and `region_id` query parameters; others are replaced with `REDACTED`, so search terms and tokens never leave the process. Log messages follow `conventions/logging.md`: ids, never personal data or secrets.

## Turning it on
- Server and worker: `OTEL_EXPORTER_OTLP_ENDPOINT` (for example `http://otel-collector:4318`). Unset, nothing is exported and nothing changes.
- Collector: `docker/otel-collector.yaml`. It drops anything without `tenant.id` and, alone, only counts what arrives. To forward to Waylo's OTLP endpoint once they provide one, add `docker/otel-collector.forward.yaml` as a second `--config` and set `FORWARD_OTLP_ENDPOINT` and `FORWARD_OTLP_AUTHORIZATION` from the secrets store. One collector can serve every tenant on a host.
- Locally: `docker compose --profile observability up -d otel-collector`, set `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` in `apps/api/.env`, and watch `docker compose logs -f otel-collector`.

## Dashboards
Per tenant, in the observability backend *(verify: the backend Waylo chooses)*:
- Requests: rate, 5xx ratio and p95 latency by `http.route` (from `spanmetrics`).
- Workflows: failed workflow spans by workflow name.
- Database: p95 query time and connection errors.
- Logs: `severity >= ERROR` by `tenant.id`.

## Alerts
| Alert | Condition | Severity |
|---|---|---|
| API errors | 5xx above 5% of requests for 5 minutes, per tenant | page |
| API latency | p95 above 2 s for 10 minutes, per tenant | ticket |
| Server down | the health check `/health` fails for 2 minutes | page |
| Worker silent | no spans from `waylo-commerce-worker` for 15 minutes | page |
| Error logs | more than 20 `ERROR` log records in 5 minutes, per tenant | ticket |
| Waylo AI key | any `waylo_ai.key_rejected` log line | ticket, to the merchant |
| Database | `ECONNREFUSED`, `too many clients` or `timeout` in error logs | page |

Each alert names the tenant and links to the matching runbook in [incident-response](runbooks/incident-response.md).

### Test alert
Run once per channel, and after any change to routing:
1. On a staging tenant, copy the "Error logs" alert with the level lowered to `INFO` and a threshold of 1, then restart the staging server: its startup logs fire it.
2. Confirm the alert reaches the right channel with the tenant ID, then delete the copy.
3. Record the date and channel in the walkthrough log in [runbooks/README.md](runbooks/README.md).
