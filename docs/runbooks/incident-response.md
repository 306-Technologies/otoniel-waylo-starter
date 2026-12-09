# Incident response

## Severity
| Level | Meaning | Response |
|---|---|---|
| SEV1 | A tenant can't take orders, or data is lost or exposed | Page now, all hands, update the merchant every 30 minutes |
| SEV2 | A feature is broken or slow for a tenant, with a workaround | Within business hours, same day |
| SEV3 | Cosmetic or one buyer | Ticket |

## First 15 minutes
1. Acknowledge the alert and say in the incident channel that you have it.
2. Find the scope: which tenants (`tenant.id`), since when, which routes. Look at the dashboards and error logs in [observability.md](../observability.md).
3. Did something change? The last deploy (GitHub Actions), a config or secret change, the provider status pages (hosting, payments, storage).
4. Stop the bleeding before finding the cause: [rollback.md](rollback.md) if it started with a release; restart a stuck worker; scale up if it's load.

## Common cases
| Symptom | Check | Action |
|---|---|---|
| `/health` fails | Container logs; did migrations fail on start? | Fix forward or roll back; a failed migration keeps the old container serving |
| 5xx on checkout | Payment provider errors in logs; Authorize.net status | Tell the merchant; no code change unless ours |
| Orders placed but no emails, webhooks or invoices | Worker running? Redis reachable? | Restart the worker; events wait in Redis |
| `too many clients` | Pool sizes x processes vs `max_connections` | Lower `DATABASE_POOL_MAX` or add PgBouncer ([database.md](database.md)) |
| Data deleted or corrupted | When, and which tables | Stop writes if spreading; [restore.md](restore.md) |
| Waylo AI key alert | The storefront's `WAYLO_AI_KEY` | Merchant or Waylo issues a new key; [secrets.md](secrets.md). Slots show an error until then, pages still work |

## Afterwards
- SEV1 and SEV2 get a written review within 5 working days: timeline, cause, what went well, actions with owners. No blame.
- Add anything this runbook lacked.
