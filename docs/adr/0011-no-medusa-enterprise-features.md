# 0011: No Medusa Enterprise Edition features

Status: proposed
Date: 2026-10-19

## Context
- Since 2.19, the core `@medusajs/*` packages declare `"SEE LICENSE IN LICENSE"` instead of MIT. The licence says Enterprise Edition materials are proprietary and need a commercial agreement with Medusa; everything else is MIT. Up to 2.18.0 the packages were MIT.
- In 2.21.2 the Enterprise materials are admin RBAC (`@medusajs/rbac`, its core flows, API routes, and dashboard pages, behind `MEDUSA_FF_RBAC`) and OIDC single sign-on (`@medusajs/auth-oidc`, the admin SSO login).
- The licence states that enabling an Enterprise feature flag is a representation that you hold a valid agreement.
- These packages are installed as dependencies of `@medusajs/medusa` whether we use them or not.
- Waylo Commerce is open source, and merchants and agencies must be able to run it without a Medusa contract.

## Decision
- Don't enable Enterprise feature flags, register Enterprise modules or providers, or copy, adapt, or vendor Enterprise code.
- Buyer roles are our own data (0003). Merchant staff permissions stay out of Phase 1. Amended 2026-11-09: they are our own build, see 0015.
- Enterprise SSO, when needed, is our own OIDC auth provider on the MIT auth provider API.
- A CI check (planned, not in `guardrails.yml` yet) fails if `medusa-config.ts`, any plugin, or `.env.template` turns on an Enterprise flag or registers an Enterprise package.
- Every Medusa upgrade checks the Enterprise materials list for new entries before merging.

Rejected:
- License Enterprise Edition: would make every merchant and agency running Waylo Commerce depend on a Medusa contract.
- Stay on 2.18: blocks every later fix and feature, and 2.21 is already our base.

## Consequences
- No fine-grained admin permissions in Phase 1. Every admin user can do everything.
- More features may move to Enterprise in later releases, which can affect upgrades.
- Waylo's legal review should confirm that shipping with Enterprise packages installed but unused is acceptable *(verify)*.
- We know it works when the CI check fails on a branch that sets `MEDUSA_FF_RBAC=true`.
