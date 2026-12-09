# 0009: One tenant, one database

Status: proposed
Date: 2026-10-19

## Context
- Waylo Commerce runs many merchants.
- Medusa 2.21.2 has no multi-tenant support. The store module holds one store per database (created at startup), there is no `store_id` on products, orders, or customers, and the admin API can read and update stores but not create one (`/admin/stores`, `/admin/stores/:id`).
- Adding a tenant column to core tables would mean patching core, which we never do.
- Medusa's default runtime modules are per process (in-memory event bus, workflow engine, locking) unless Redis modules are registered.

## Decision
- Each tenant is its own Medusa deployment (a server and a worker instance) with its own Postgres database and its own Redis namespace. A key prefix is naming, not isolation: tenants that share a Redis server each get their own Redis ACL user restricted to their key prefix and channels, or their own instance. No tenant holds credentials that can read another tenant's keys.
- Every tenant runs the same release. Differences between tenants are settings and data only, never code branches or per-tenant plugins.
- The tenant ID is configuration (an env variable), attached to logs, traces, and outbound webhooks.
- Several storefronts for one tenant use native sales channels and publishable API keys.
- Shared infrastructure (database servers, clusters, Redis instances) is a hosting choice and doesn't change this model.

Rejected:
- Shared database with a tenant column: needs core patches and makes one bad query a cross-tenant leak.
- Postgres schema per tenant in one database: Medusa assumes one schema, and migrations and connections get complicated for little gain.
- Medusa multi-store in one database: not supported in 2.21.

## Consequences
- Isolation is strong and simple.
- Releases must run migrations across every tenant database, and stop on the first failure. The release tooling handles this.
- Cost per tenant includes a server, a worker, and a database. Hosting decides how much is shared.
- Cross-tenant reporting reads from each tenant or from exported events, never from a shared database.
- We know it works when a second tenant is created from the add-a-tenant script, and nothing in either database refers to the other.
