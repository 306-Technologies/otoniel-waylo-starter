# Changesets

Every PR that changes a published package adds a changeset: `pnpm changeset`.

Core packages are a fixed group in `config.json`, so they always release on one version number ([ADR 0013](../docs/adr/0013-core-plugins-ship-through-a-preset.md)). Add each new core plugin to that group.
