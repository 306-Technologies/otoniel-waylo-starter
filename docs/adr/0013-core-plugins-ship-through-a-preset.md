# 0013: Core plugins ship together through a preset

Status: proposed
Date: 2026-10-20

## Context
- Waylo Commerce is B2B-native. Company accounts, customer pricing, pack sizes, quotes, quick order, tax, Waylo Pay, webhooks, and data sync are the product, not options.
- Developers create projects that depend on our packages from npm. If each plugin is installed and registered by hand, projects drift apart, and docs, skills, and community plugins can't rely on B2B being there.
- The plugins depend on each other (0002). Removing one breaks the ones above it, and every removable combination would need its own tests.

## Decision
- A core tier: the backend plugins in the plugin map in `architecture.md`. All are installed in every project.
- `@waylo-commerce/preset` lists every core plugin as an exact-version dependency. `withWayloCommerce()` registers them, their providers, and the production runtime modules. `apps/api` uses it the same way a generated project will.
- Core plugins can't be removed. Features are switched off with tenant settings (`quote.enabled`, `approval.enabled`, `catalog.mode`). This follows 0008.
- All core packages release together on one version number (a changesets fixed group). A project upgrades by bumping the preset and running migrations.
- Optional add-ons outside the core are opted into through `withWayloCommerce(config, { addons })`.

Rejected:
- Install plugins one by one: easier to trim, but projects drift and every combination needs testing.
- Independent versions per plugin: a compatibility matrix for developers to track on every upgrade.

## Consequences
- Every release tests one configuration: all core plugins together.
- A merchant who never uses quotes still has the quote tables, switched off.
- A breaking change in one core plugin is a major version for the whole core.
- We know it works when a fresh `apps/api` boots with only `withWayloCommerce()` in its config and every core plugin's routes respond.
