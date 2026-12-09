# MCP server

What an MCP client gets from `@waylo-commerce/mcp` (ADR 0020, revised by ADR 0023). Tool inputs and results: `tools.v2.json` (`tools.v1.json` describes the secret-key tools, which v2 keeps).

## Endpoints
- `POST /mcp/admin`: staff. A staff OAuth access token (`Authorization: Bearer wmcp_at_…`) or an admin secret API key (`Authorization: Basic <key>`) for unattended automation.
- `POST /mcp/store`: buyers. A customer OAuth access token only.
- `POST /mcp`: the secret-key alias of `/mcp/admin`, kept for one minor release. It answers with `Deprecation: true` and `Link: </mcp/admin>; rel="successor-version"`, and refuses OAuth tokens. It will then answer `410`.
- Model Context Protocol over Streamable HTTP, stateless, JSON responses (`enableJsonResponse`), so clients send `Accept: application/json, text/event-stream`. `GET` and `DELETE` answer `405`.
- Each endpoint registers only its own tools: `/mcp/admin` has `search_api`, `call_admin_api` and `call_store_api`; `/mcp/store` has `search_api` (store operations only) and `call_store_api`.
- `MCP_BACKEND_URL`, when set, must be `https` or `http` on localhost, because the tools send credentials to it.
- Rate limits per person (or API key) and endpoint, in one-minute windows: 120 requests on `/mcp/admin`, 30 on `/mcp/store`. Over the limit: `429` with `Retry-After`. JSON-RPC batches are refused with `400`, so each request carries one message.

## Signing in (OAuth 2.1)
The store is the authorization server for both endpoints.

| Route | Does |
|---|---|
| `GET /.well-known/oauth-authorization-server` | Authorization server metadata (RFC 8414) |
| `GET /.well-known/oauth-protected-resource/mcp/admin`, `…/mcp/store` | Protected resource metadata (RFC 9728) |
| `POST /oauth/register` | Dynamic client registration (RFC 7591). Public clients only (`token_endpoint_auth_method: none`). Redirect URIs must be `https`, or `http` on `localhost`, `127.0.0.1` or `[::1]`. 20 registrations a minute per address |
| `GET /oauth/authorize` | The consent page: names the client and the full redirect URI (warning when it isn't on this computer), and signs the person in with email and password through `/auth/user/emailpass` or `/auth/customer/emailpass`. Every error renders on the page; nothing redirects before the person acts |
| `POST /oauth/authorize` | Used by the consent page: approve with the person's Medusa token, or deny. Answers `{ redirect_to }` with `code`, `state` and `iss` (RFC 9207), or `error=access_denied` |
| `POST /oauth/token` | `authorization_code` (PKCE S256 required) and `refresh_token` grants, form-encoded or JSON |
| `POST /oauth/revoke` | Revokes the connection a token belongs to (RFC 7009). Always `200` |

- `resource` (RFC 8707) is required on authorize and names the endpoint: a URL whose path is `/mcp/admin` or `/mcp/store`. The token only works there. Staff sign in for `/mcp/admin` and need the `mcp:view` permission; customers sign in for `/mcp/store`.
- Access tokens are opaque (`wmcp_at_…`) and last an hour. Refresh tokens (`wmcp_rt_…`) last 30 days and rotate on use; a reused one revokes the whole connection. Codes (`wmcp_ac_…`) last 10 minutes, work once, and a wrong `code_verifier` or `redirect_uri` burns them; a spent code sent again revokes the connection it created. Every secret is stored as a SHA-256 hash.
- A `401` from either endpoint carries `WWW-Authenticate: Bearer resource_metadata="…"`, and `error="invalid_token"` for a token that is unknown, expired, revoked, for the other endpoint, or whose person no longer exists.
- `MCP_PUBLIC_URL` sets the issuer and metadata URLs, and is required in production. Elsewhere, without it, they come from the request's protocol and host. Metadata answers with `Cache-Control: no-store`.
- `POST /oauth/authorize` requires a completed MFA challenge on the sign-in token.
- Errors on the OAuth routes are RFC 6749 shaped: `{ error, error_description }`.
- Not supported yet: sign-in providers other than email and password, and accounts that need a second sign-in step.

## Who can do what
- **Staff (OAuth):** each call runs as the signed-in user with a five-minute Medusa token, so the route's validation and the access-control guard decide it as in the dashboard. On top, the `mcp` access area: `mcp:view` to connect and read, `mcp:edit` to make changes (refused with `mcp_not_allowed` and `mcp_read_only`). Super Admins have both. `call_store_api` calls store routes as a guest with the store's publishable key.
- **Buyers (OAuth):** `call_store_api` sends the customer's token and the store's publishable key (the `mcp.store_publishable_key` setting, else the oldest active key). Store routes scope data to the customer and their company; the MCP server adds no data rules.
- **Secret API keys:** v1 rules unchanged: read-only unless `mcp.allow_writes` is on, then only the write allow list; `call_store_api` is `GET` only.
- **Refused for everyone:** writes to roles and role assignments (`/admin/access-control`, `/admin/rbac`, `/admin/views/access-*`), API keys, invites, users, automations, `/admin/mcp`, `/store/mcp` and workflow runs; reads of invites, API keys, workflow runs, automations, notifications, search indexes and MCP connections and audit (`write_not_allowed`, `read_not_allowed`). Buyers also can't use payment session routes or send `email` to `/store/customers/me`. Auth routes live under `/auth`, which no tool reaches. The lists match the path as Express does: regardless of case and of a trailing slash.

## Confirmation
- Needs a person to confirm: every `DELETE`; on admin routes refunds, payment captures, marking a payment collection paid, order cancels, credit lines and transfers, return, claim and exchange completion, order edit confirms, draft order conversion, price list changes, tax rule changes and company credit changes; on store routes placing an order (`/store/carts/{id}/complete`), accepting a quote, approval decisions, employee changes and spending limit changes.
- The first call returns `confirmation_required` (not an error) with a `summary` and a `confirm_token`. The call runs only when it is repeated with that token: single-use, 5 minutes, bound to the person, method, path, query and body. A spent, expired or mismatched token is refused with `confirmation_invalid`, and spent either way.
- The server is stateless, so it can't ask the client through MCP elicitation mid-call; the token is the only way. The client must show the summary to the person before repeating the call. Write tools carry `destructiveHint: true`.
- Confirmation is advisory: the client that receives the token can repeat the call without asking. It stops an honest client acting on its own, not a malicious one; the person's role and the refused lists are the hard limits.

## Audit
- Every tool call is recorded: actor type and ID, client ID, endpoint, tool, method, path (no query), route status and refusal code. Never bodies or query values. Kept 90 days.
- Super Admins list it with `GET /admin/mcp/audit` and under **Settings > MCP server**, and list and revoke everyone's connections with `/admin/mcp/connections`. Staff list and revoke their own with `/admin/mcp/me/connections` (and on **Profile**); buyers with `/store/mcp/connections` (and on their account page).

## Tools
The index lists specified routes; `search_api` leaves out operations whose route isn't registered on this server.

| Tool | Does |
|---|---|
| `search_api` | Searches the operations: the core commerce routes for the pinned version (`source: "core"`) and Waylo Commerce's routes (`source: "waylo"`). Store operations only on `/mcp/store`. Returns the method, path, summary and the parameter and body field names to call it with |
| `call_admin_api` | Calls an `/admin` route as the signed-in staff member, or with the secret API key, over HTTP to this server, so validation and access control apply |
| `call_store_api` | Calls a `/store` route: as the signed-in buyer on `/mcp/store`, as a guest on `/mcp/admin`. Never sends a secret key |

## Results
- A call returns the route's HTTP status and its JSON body (`structuredContent`, and the same JSON as text). A `4xx` or `5xx` from the route is a tool error (`isError: true`) carrying that status and body.
- Refusals by the MCP server itself are tool errors with a `code`: `writes_disabled`, `write_not_allowed`, `read_not_allowed`, `invalid_path`, `no_publishable_key`, `mcp_not_allowed`, `mcp_read_only`, `confirmation_invalid`. `confirmation_required` is a result, not an error.
- Bodies over 100,000 characters are cut, with `truncated: true`. A route that takes over 30 seconds fails the call with status `504`, and an unreachable one with `502`.

## Versioning
`v2` may gain optional inputs, result fields and error codes. A removed tool, input or field, or a new required input, is a new version.
