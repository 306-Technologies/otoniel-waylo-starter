import type { AccessArea, AccessAreaGroup } from "./types"

const routes = (...prefixes: string[]) =>
  prefixes.map((prefix) => `/admin/${prefix}*`)

export const ACCESS_AREA_GROUPS: AccessAreaGroup[] = [
  "Orders",
  "B2B",
  "Catalog",
  "Customers",
  "Marketing",
  "Other",
  "General settings",
  "Developer settings",
]

// Every admin route and page belongs to one area. A Waylo Commerce plugin
// that adds an admin route or page adds its area here, or the coverage test
// fails. Anything not listed falls to `other`.
export const ACCESS_AREAS: AccessArea[] = [
  {
    key: "orders",
    label: "Orders",
    group: "Orders",
    description: "Orders, returns, claims, exchanges, payments and fulfillments",
    pages: ["/orders*"],
    routes: routes(
      "orders",
      "order-edits",
      "order-changes",
      "returns",
      "claims",
      "exchanges",
      "fulfillments",
      "payments",
      "payment-collections"
    ),
  },
  {
    key: "draft_orders",
    label: "Draft orders",
    group: "Orders",
    description: "Create and edit draft orders",
    pages: ["/draft-orders*"],
    routes: [...routes("draft-orders"), "/admin/companies/:id/draft-orders*"],
  },
  {
    key: "reservations",
    label: "Reservations",
    group: "Orders",
    description: "Stock reservations",
    pages: ["/reservations*"],
    routes: routes("reservations"),
  },
  {
    key: "companies",
    label: "Companies",
    group: "B2B",
    description:
      "Companies, their addresses, employees, spending limits and sales reps",
    pages: ["/companies*"],
    routes: [
      ...routes("companies", "sales-reps"),
      "/admin/customers/:id/company*",
      // The companies table's columns and saved views.
      "/admin/views/companies*",
    ],
  },
  {
    key: "company_credit",
    label: "Net terms",
    group: "B2B",
    description:
      "Give companies net terms so their buyers can pay by invoice. Limits, balances and unpaid invoices are financial, so reading them needs view",
    pages: ["/companies/:id/credit*"],
    routes: ["/admin/companies/:id/credit*"],
    restrict_reads: true,
  },
  {
    key: "quotes",
    label: "Quotes",
    group: "B2B",
    description: "Buyer quotes, quote messages and sending or rejecting quotes",
    pages: ["/quotes*"],
    // Includes the quotes table's columns and saved views.
    routes: [...routes("quotes"), "/admin/views/quotes*"],
  },
  {
    key: "approvals",
    label: "Approvals",
    group: "B2B",
    description: "Buyer approval requests across companies",
    pages: ["/approval-requests*"],
    // Includes the approvals table's columns and saved views.
    routes: [
      ...routes("approval-requests"),
      "/admin/views/approval-requests*",
    ],
  },
  {
    key: "products",
    label: "Products",
    group: "Catalog",
    description: "Products, variants, options and uploads",
    pages: ["/products*"],
    routes: routes(
      "products",
      "product-variants",
      "product-options",
      "uploads"
    ),
  },
  {
    key: "import",
    label: "Import",
    group: "Catalog",
    description:
      "Import products from other platforms. Edit is catalog-wide write access: an import changes the price, stock and categories of any product whose SKU is in the file. Grant it with Products edit",
    pages: ["/imports*"],
    routes: [
      ...routes("imports"),
      // The imports and products tables' columns and saved views.
      "/admin/views/imports*",
      "/admin/views/import-products*",
    ],
  },
  {
    key: "data_sync",
    label: "Data sync",
    group: "Catalog",
    description:
      "Products, prices, customer groups and stock sent by connected systems. Edit is catalog-wide write access: a sync changes any product, price or stock level it addresses",
    pages: [],
    routes: routes("data-sync"),
  },
  {
    key: "collections",
    label: "Collections and categories",
    group: "Catalog",
    description: "Product collections and categories",
    pages: ["/collections*", "/categories*"],
    routes: routes("collections", "product-categories"),
  },
  {
    key: "inventory",
    label: "Inventory",
    group: "Catalog",
    description: "Inventory items and stock levels",
    pages: ["/inventory*"],
    routes: routes("inventory-items"),
  },
  {
    key: "price_lists",
    label: "Price lists",
    group: "Catalog",
    description: "Sale prices, customer group prices and quantity tiers",
    // A variant's tiers are price list prices, edited from the variant page.
    pages: ["/price-lists*", "/products/:id/variants/:variant_id/price-tiers*"],
    routes: [...routes("price-lists"), "/admin/product-variants/:id/price-tiers*"],
  },
  {
    key: "customers",
    label: "Customers",
    group: "Customers",
    description: "Customers and customer groups",
    pages: ["/customers*", "/customer-groups*"],
    routes: routes("customers", "customer-groups"),
  },
  {
    key: "promotions",
    label: "Promotions",
    group: "Marketing",
    description: "Promotions and campaigns",
    pages: ["/promotions*", "/campaigns*"],
    routes: routes("promotions", "campaigns"),
  },
  {
    key: "other",
    label: "Other tools",
    group: "Other",
    description: "Any page or action not listed above",
    pages: ["/*"],
    routes: ["/admin/*"],
  },
  {
    key: "settings_store",
    label: "Store",
    group: "General settings",
    description: "Store details and currencies",
    pages: ["/settings/store*"],
    routes: routes("stores", "currencies"),
  },
  {
    key: "settings_b2b",
    label: "B2B settings",
    group: "General settings",
    description: "Tenant B2B rules such as approvals, quotes and spending",
    pages: ["/settings/b2b*"],
    routes: routes("b2b-settings"),
  },
  {
    key: "settings_invoices",
    label: "Invoices",
    group: "General settings",
    description: "Seller details, numbering and notes printed on order invoices",
    pages: ["/settings/invoices*"],
    routes: routes("invoice-settings"),
  },
  {
    key: "settings_users",
    label: "Users",
    group: "General settings",
    description: "Edit and delete admin users",
    pages: ["/settings/users*"],
    routes: routes("users"),
  },
  {
    key: "settings_invites",
    label: "Invites",
    group: "General settings",
    description: "Invite admin users. Invites carry sign-up tokens, so reading them needs view",
    pages: [],
    routes: routes("invites"),
    restrict_reads: true,
  },
  {
    key: "settings_regions",
    label: "Regions and tax",
    group: "General settings",
    description: "Regions, tax regions, tax rates and price preferences",
    pages: ["/settings/regions*", "/settings/tax-regions*"],
    routes: routes(
      "regions",
      "tax-regions",
      "tax-rates",
      "tax-providers",
      "price-preferences"
    ),
  },
  {
    key: "tax_rules",
    label: "Tax rules",
    group: "General settings",
    description: "Percentage, flat, per-unit, volume and per-measure taxes of each tax region",
    pages: ["/settings/tax-regions/:id/tax-rules*"],
    routes: routes("tax-rules", "tax-rule-products"),
  },
  {
    key: "settings_channels",
    label: "Sales channels",
    group: "General settings",
    description: "Sales channels",
    pages: ["/settings/sales-channels*"],
    routes: routes("sales-channels"),
  },
  {
    key: "settings_locations",
    label: "Locations and shipping",
    group: "General settings",
    description: "Stock locations, shipping profiles and shipping options",
    pages: ["/settings/locations*"],
    routes: routes(
      "stock-locations",
      "shipping-profiles",
      "shipping-options",
      "shipping-option-types",
      "fulfillment-sets",
      "fulfillment-providers"
    ),
  },
  {
    key: "settings_catalog",
    label: "Product types and tags",
    group: "General settings",
    description: "Product types, product tags and property labels",
    pages: [
      "/settings/product-types*",
      "/settings/product-tags*",
      "/settings/property-labels*",
    ],
    routes: routes("product-types", "product-tags", "property-labels"),
  },
  {
    key: "settings_product_attributes",
    label: "Product attributes",
    group: "General settings",
    description: "Product attributes and their options. A product's values are part of the product",
    pages: ["/settings/product-attributes*"],
    routes: [
      ...routes("product-attributes"),
      // The attributes table's columns and saved views.
      "/admin/views/product-attributes*",
    ],
  },
  {
    key: "settings_reasons",
    label: "Return and refund reasons",
    group: "General settings",
    description: "Return reasons and refund reasons",
    pages: ["/settings/return-reasons*", "/settings/refund-reasons*"],
    routes: routes("return-reasons", "refund-reasons"),
  },
  {
    key: "settings_translations",
    label: "Translations",
    group: "General settings",
    description: "Locales and translations",
    pages: ["/settings/translations*"],
    routes: routes("locales", "translations"),
  },
  {
    key: "settings_api_keys",
    label: "API keys",
    group: "Developer settings",
    description: "Publishable and secret API keys",
    pages: ["/settings/publishable-api-keys*", "/settings/secret-api-keys*"],
    routes: routes("api-keys"),
    restrict_reads: true,
    super_admin_writes: true,
  },
  {
    key: "settings_workflows",
    label: "Workflows",
    group: "Developer settings",
    description: "Workflow executions",
    pages: ["/settings/workflows*"],
    routes: routes("workflows-executions"),
    restrict_reads: true,
    // Running a workflow with any input can do anything, including
    // assigning roles.
    super_admin_writes: true,
  },
  {
    key: "settings_mcp",
    label: "MCP server",
    group: "Developer settings",
    description: "Whether AI clients connected to the MCP server may make changes",
    pages: ["/settings/mcp*"],
    routes: routes("mcp"),
    // Turning on writes widens what every MCP key can change.
    super_admin_writes: true,
  },
  {
    key: "mcp",
    label: "MCP connections",
    group: "Developer settings",
    description:
      "Connect an AI client through MCP as yourself: view to connect and read, edit to make changes your role allows",
    pages: [],
    routes: [],
    actions: ["view", "edit"],
  },
  {
    key: "settings_automations",
    label: "Automations",
    group: "Developer settings",
    description: "Webhooks, emails and Slack messages sent on store events. Deliveries carry store data, so reading them needs view",
    pages: ["/settings/automations*"],
    routes: [
      ...routes("automations"),
      // The automations and deliveries tables' columns and saved views.
      "/admin/views/automations*",
      "/admin/views/automation-deliveries*",
    ],
    restrict_reads: true,
    // An automation can send store data to any URL.
    super_admin_writes: true,
  },
  {
    key: "settings_cms_sync",
    label: "CMS sync",
    group: "Developer settings",
    description: "Sync of products, categories and collections to the CMS: status, full syncs and retries",
    pages: ["/settings/cms-sync*"],
    routes: [
      ...routes("cms-sync"),
      // The records table's columns and saved views.
      "/admin/views/cms-sync-items*",
    ],
  },
  {
    key: "settings_notifications",
    label: "Notifications",
    group: "Developer settings",
    description: "Sent notifications, which can carry links and tokens",
    pages: [],
    routes: routes("notifications"),
    restrict_reads: true,
  },
  {
    key: "settings_search",
    label: "Search indexes",
    group: "Developer settings",
    description: "Search and index engine settings",
    pages: ["/settings/search*"],
    routes: routes("search-indexes", "index"),
    restrict_reads: true,
  },
]

export const ACCESS_CONTROL_PAGE = "/settings/access-control"

// Every signed-in admin can call these, whatever their roles.
export const OPEN_ROUTES = [
  "/admin/access-control/me",
  "/admin/invites/accept",
  // Each staff member's own MCP connections.
  "/admin/mcp/me/*",
]

export const OPEN_PAGES = ["/settings", "/settings/profile*"]

// Only Super Admins, and no role can grant these. A reset-password response
// carries the reset token, so it would hand over any account.
export const SUPER_ADMIN_ROUTES = [
  "/admin/access-control/*",
  // The users and roles tables' columns and saved views.
  "/admin/views/access-users*",
  "/admin/views/access-roles*",
  "/admin/users/:id/reset-password",
  "/admin/rbac*",
  // Everyone's MCP connections and calls.
  "/admin/mcp/connections*",
  "/admin/mcp/audit*",
]
