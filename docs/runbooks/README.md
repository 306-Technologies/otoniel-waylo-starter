# Runbooks

Step-by-step procedures for running a tenant in production, written for the on-call engineer. Background is in [deployment.md](../deployment.md), [release.md](../release.md) and [observability.md](../observability.md).

| Runbook | Use it to |
|---|---|
| [deploy.md](deploy.md) | Release a version to every tenant |
| [rollback.md](rollback.md) | Go back to the previous release |
| [restore.md](restore.md) | Restore a tenant database to a point in time |
| [database.md](database.md) | Connection pooling, backups and migrations across tenants |
| [secrets.md](secrets.md) | Where production secrets live, and rotating one |
| [incident-response.md](incident-response.md) | Respond to an alert or outage |

Placeholders like `<tenant>` and `<sha>` are filled in at the time. Addresses, hosts and credentials live in the secrets store and the hosting platform, never here.

## Walkthrough log
Every runbook is walked through once on staging before it is relied on, and again after it changes. Record it here.

| Runbook | Date | By | Notes |
|---|---|---|---|
| deploy | | | |
| rollback | | | |
| restore | | | |
| database (migrations across tenants) | | | |
| secrets (rotation) | | | |
| incident response (test alert) | | | |
