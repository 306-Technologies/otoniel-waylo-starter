---
"@waylo-commerce/mcp": minor
"@waylo-commerce/preset": minor
"@waylo-commerce/b2b-settings": minor
"@waylo-commerce/access-control": minor
"@waylo-commerce/types": minor
---

Add the MCP server plugin: `POST /mcp` lets an AI client search the admin and store APIs and call their routes with an admin secret API key. Calls are read-only unless a Super Admin turns on writes under Settings > MCP server (`mcp.allow_writes`, `POST /admin/mcp/settings`), and even then the tools only create and update companies, customers, draft products (without prices, and only while still drafts) and new categories, tags and types, with an allow list of fields per route. Serve `GET` and `POST /admin/b2b-settings`. The preset registers the plugin as a core plugin.
