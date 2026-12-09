// Admin injection zones the CMS sync page exposes, so other plugins' widgets can target them
// with type checking. Shipped as the package's types entry (docs/conventions/admin.md).
declare module "@medusajs/admin-shared" {
  interface InjectionZoneRegistry {
    "cms_sync.list": true
  }
}

export {}
