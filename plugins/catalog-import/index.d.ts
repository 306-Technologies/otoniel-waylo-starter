// Admin injection zones the import pages expose, so other plugins' widgets can target them with type
// checking. Shipped as the package's types entry (docs/conventions/admin.md).
declare module "@medusajs/admin-shared" {
  interface InjectionZoneRegistry {
    "import.list": true
    "import.details": true
    "import.details.side": true
  }
}

export {}
