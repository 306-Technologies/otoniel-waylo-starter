# 0023: MCP for staff and buyers, signed in as themselves

Status: accepted
Date: 2026-11-20

## Context
- [0020](0020-mcp-server-plugin.md) serves MCP at `POST /mcp` for admin secret API keys only. Writes are off by default, and even when on they reach an allow list of companies, customers, draft products and a few create-only routes. Store calls are guest `GET`s with a publishable key.
- What merchants need is different:
  - Staff can do through MCP whatever they can do in the dashboard, limited by their own role.
  - Buyers can work with their own account through MCP: approval requests and decisions, quotes, their company, employees and spending, cart status.
  - A buyer can never reach anything under `/admin`.
- A secret API key isn't limited by roles ([0015](0015-admin-access-control.md)). So every MCP session runs with more access than the person using it, the logs show a key instead of a person, and removing one person's access means rotating a shared key.
- The allow list was the right limit for a shared key. Once each request carries a person's identity, their role is the right limit, and the allow list only blocks work the dashboard already allows them.
- The MCP specification defines authorization as OAuth 2.1: protected resource metadata (RFC 9728), authorization server metadata (RFC 8414), the authorization code flow with PKCE, and dynamic client registration (RFC 7591). Claude Code and the Claude apps sign in this way, so a person can connect by logging in instead of pasting a key.
- Text buyers write (company names, quote and approval messages, addresses) reaches the model's context and can steer what it asks for next. Broader writes make that worse, so actions that move money or delete data need a person to confirm them.

## Decision

### Two endpoints
- `POST /mcp/admin` is for staff. It accepts a staff OAuth token, or an admin secret API key for unattended automation.
- `POST /mcp/store` is for buyers. It accepts only a customer OAuth token.
- Each endpoint registers only its own tools. Admin tools don't exist on `/mcp/store`, so there's nothing for a buyer to reach. One endpoint that switched tools on the actor type was rejected: a single bug would expose admin tools to buyers.
- `/mcp` keeps serving the admin endpoint for secret keys for one minor release, then answers `410` pointing to `/mcp/admin`.

### Signing in
- The store is the OAuth 2.1 authorization server for both endpoints, using the authorization code flow with PKCE. It also supports dynamic client registration, because MCP clients register themselves.
- Staff sign in with Medusa user auth and buyers with customer auth, on a consent page that names the client and what it will be able to do. Any auth provider the store has configured works, because the page uses the existing auth routes.
- Access tokens are opaque, last one hour and are bound to one endpoint (resource indicator, RFC 8707). A token for `/mcp/store` is refused on `/mcp/admin`, and the reverse.
- Refresh tokens last 30 days and rotate on use. A reused refresh token revokes the whole grant.
- Tokens and codes are stored hashed, in a new `mcp_auth` module (clients, grants, codes, tokens).
- On each tool call, the server mints a short-lived Medusa JWT for the signed-in actor and sends it to the route. Routes, validation and the access-control guard then see the same actor they'd see from the dashboard or the storefront. No route changes.
- Metadata lives at `/.well-known/oauth-protected-resource/mcp/admin`, `/.well-known/oauth-protected-resource/mcp/store` and `/.well-known/oauth-authorization-server`. A `401` from either endpoint carries `WWW-Authenticate` with the metadata URL, so clients find the sign-in on their own.
- Staff see and revoke their connected clients under **Profile**. Super Admins see and revoke everyone's under **Settings > MCP server**. Buyers see and revoke theirs on the storefront account page.

### Staff: the role decides
- With a staff token, `call_admin_api` and `call_store_api` take any method. The access-control guard decides each call from the user's roles, exactly as for the dashboard.
- The write allow list and the store-wide `mcp.allow_writes` setting no longer apply to staff tokens.
- A new access area, `mcp`, decides who may connect at all: `view` to connect and read, `edit` to make changes through MCP. The endpoint checks it on every call, in addition to the route's own area. A Super Admin can let a role use the dashboard while keeping its MCP sessions read-only.
- These are refused on both endpoints, for every actor:
  - **Writes:** roles and role assignments, API keys, invites, users' passwords and emails, auth routes, `/admin/mcp/*`, running workflows.
  - **Reads:** invites, API keys, workflow runs, automation deliveries, notifications.

  They are either a way to gain access or they hold tokens. These lists stay in code, with unit tests.
- Secret API keys keep [0020](0020-mcp-server-plugin.md)'s rules unchanged (read-only unless `mcp.allow_writes` is on, then only the allow list), because a key isn't limited by roles.

### Buyers: their own account only
- `/mcp/store` registers `search_api` over store operations only, and `call_store_api` with `GET`, `POST` and `DELETE`.
- Calls go only to `/store/` paths, with the buyer's JWT and the store's publishable key. The key is the `mcp.store_publishable_key` setting, or else the oldest active key.
- Store routes already scope data to the signed-in customer and their company (approvals, quotes, `/store/companies/me/*`). Neither the endpoint nor the tools add their own data rules.
- Refused for buyers: auth routes, the customer's email and password routes, and payment session routes.

### Confirmation before risky actions
- Some calls need a person to confirm them first:
  - **Admin:** `DELETE`, and an action list covering refunds, payment capture, order cancel, return and claim completion, order edit confirm, draft order conversion and price list changes.
  - **Store:** cart completion, quote accept, approval decisions, employee removal and spending limit changes.
- When a client supports MCP elicitation, the server asks it for a yes or no, with a summary of the call. Otherwise the first call returns `confirmation_required` with the summary and a `confirm_token`. The token is single-use, lasts 5 minutes, and is bound to the actor, method, path and a hash of the body. The call runs only when it's repeated with that token.
- Write tools carry `destructiveHint: true`, so clients that honour hints ask before running them.

### Audit, limits and search
- Every tool call is recorded in an `mcp_audit_entry` table: actor type and id, client id, endpoint, tool, method, path, status, refusal code and time. It never records bodies or query values.
- **Settings > MCP server** lists the entries, filtered by person and date. Entries are deleted after 90 days.
- Rate limits are per actor (counted in Postgres, see the implementation notes): 120 calls a minute on `/mcp/admin` and 30 on `/mcp/store`. Over the limit, the call answers `429` with `Retry-After`.
- The operation index marks each operation with whether a route is registered at boot. `search_api` leaves out operations that aren't built yet.

Rejected:
- **Personal access tokens per user:** people would paste long-lived secrets into clients, and buyers can't manage them.
- **Forwarding the dashboard or storefront session JWT:** it expires within a day, is never asked for with consent, and can't be revoked per client.
- **Keeping the allow list for staff:** it blocks work their role allows, so dashboard parity would never be reached.

## Consequences
- This changes [0020](0020-mcp-server-plugin.md) on authentication, staff writes and store access. 0020 still holds for secret API keys, the operation index and the HTTP round trip through the routes.
- The tool contract moves to `docs/specs/mcp/tools.v2.json`. The endpoint paths, the `confirm_token` input and the new refusal codes are versioned there.
- The OAuth server, token storage, consent page and the refused lists are security-sensitive. They need the security auditor before merge, and tests for:
  - a store token on `/mcp/admin`
  - an admin token on `/mcp/store`
  - refresh token reuse
  - PKCE mismatch
  - a confirm token replayed or reused with a different body
- A staff member with a broad role can now change a lot through an AI client. The `mcp` area and the confirmation step are the limits. Merchants should keep MCP `edit` to the roles that need it.
- Prompt injection from buyer-written text remains. Confirmation covers money and deletions, but not every update a role allows, and the docs must say so.
- Store data read through MCP still goes to the client's AI provider. The consent page says so.
- The `/mcp` alias must be removed on schedule, or secret-key access lingers.
- Dedicated tools for frequent tasks (find an order, a buyer's approval status, a quote's state) are a follow-up, measured on how often the generic tools fail.

## Implementation notes
- **No elicitation.** The server is stateless with JSON responses, so it can't send an elicitation request in the middle of a tool call. Confirmation always uses the `confirm_token` round trip, and the tool result tells the client to ask the person first.
- **Rate limits in Postgres.** The counters are one row per actor in the `mcp_auth` module, incremented with a single upsert, rather than in Redis: adding a Redis client to the plugin pulled a second copy of `@medusajs/framework` into the lockfile. A counting failure lets the call through and is logged.
- **Sign-in page.** It signs in with email and password through `/auth/{user|customer}/emailpass`. Other auth providers and accounts with a second sign-in step aren't supported on the page yet *(follow-up)*.
- **Resource indicator.** `resource` is matched by path (`/mcp/admin` or `/mcp/store`), so a store behind a proxy that rewrites the host still matches. `MCP_PUBLIC_URL` fixes the issuer and metadata URLs.
- **Store key setting.** `mcp.store_publishable_key` is set with `POST /admin/mcp/settings` (Super Admins), like `mcp.allow_writes`.
- **Confirmation list.** Company credit changes are added to the admin money actions; exchanges are confirmed like claims.
- **Security review.** Automations are refused for writes as well as reads (an automation can send store data to any URL, and its responses carry signing secrets). Policy paths are matched without case or trailing slash, as Express routes them. JSON-RPC batches are refused so the rate limit counts messages. Authorization errors render on the consent page instead of redirecting, the page shows the full redirect URI, a replayed code revokes its grant, and `MCP_PUBLIC_URL` is required in production.
- **Open risks** *(decide)*: open client registration lets anyone send a staff member, Super Admins included, a link to a real consent page for a client they control; a setting to switch staff OAuth off or limit it to loopback redirects is a follow-up. Grants survive a password change until revoked. Confirmation is advisory against a malicious client.

