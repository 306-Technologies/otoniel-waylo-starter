---
"@waylo-commerce/mcp": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/b2b-settings": minor
"@waylo-commerce/types": minor
---

MCP for staff and buyers, signed in as themselves (ADR 0023). `POST /mcp/admin` takes a staff OAuth token, limited by the person's role and the new `mcp` access area, or a secret API key with the old rules; `POST /mcp/store` takes a customer OAuth token and reaches store routes only. OAuth 2.1 with PKCE, dynamic client registration, metadata endpoints and a consent page; refresh tokens rotate, and a reused one revokes the connection. Refunds, cancels, deletes and similar calls need a single-use confirm token. Every tool call is audited (`GET /admin/mcp/audit`, Settings > MCP server), connections are listed and revoked by staff, Super Admins and buyers, and calls are rate limited per person. Adds the `mcp.store_publishable_key` setting. `POST /mcp` stays as the secret-key alias for one minor release.
