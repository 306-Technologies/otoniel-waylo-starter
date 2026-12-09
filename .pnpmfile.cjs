// @medusajs/types declares an optional `vite` peer. The storefront uses vite 8
// and the Medusa admin vite 7, so pnpm installs one copy of @medusajs/types per
// vite version. Plugins then compile against both copies and
// `container.resolve(...)` loses its types. Dropping the peer keeps a single copy.
// pnpm 8 `overrides` don't apply to peer dependencies, hence this hook.
// Its vite types now come from the vite hoisted to the root (the admin's 7.x).
// Remove this file when Medusa drops the peer or the storefront and admin share
// a vite major. scripts/check-single-medusa-types.mjs guards it in CI.
function readPackage(pkg) {
  if (pkg.name === "@medusajs/types") {
    if (pkg.peerDependencies) delete pkg.peerDependencies.vite;
    if (pkg.peerDependenciesMeta) delete pkg.peerDependenciesMeta.vite;
  }
  return pkg;
}

module.exports = { hooks: { readPackage } };
