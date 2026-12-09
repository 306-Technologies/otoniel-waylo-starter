import type { B2BSettings } from "@waylo-commerce/types"

// Defaults from the settings catalogue in docs/architecture.md.
export const B2B_SETTING_DEFAULTS: B2BSettings = {
  "catalog.visibility": "public",
  "catalog.mode": "commerce",
  "company.signup_requires_approval": false,
  "company.default_role": "buyer",
  "company.role_permissions": {
    admin: [
      "manage_company",
      "manage_employees",
      "approve",
      "view_company_orders",
      "view_company_quotes",
      "shop",
    ],
    buyer: ["shop"],
    viewer: ["view_company_orders", "view_company_quotes"],
  },
  "company.invite_ttl_hours": 168,
  "quote.enabled": true,
  "quote.validity_days": 30,
  "spending.default_period": "monthly",
  "spending.week_starts_on": "monday",
  "spending.timezone": "America/New_York",
  "spending.over_limit_action": "require_approval",
  "spending.require_limit_currency_match": false,
  "approval.enabled": false,
  "approval.threshold_amount": {},
  "approval.required_approvals": 1,
  "approval.request_ttl_hours": 72,
  "approval.allow_self_approval": false,
  "mcp.allow_writes": false,
  "mcp.store_publishable_key": null,
}
