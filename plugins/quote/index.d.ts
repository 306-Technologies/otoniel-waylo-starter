// Admin injection zones the quote pages expose, so other plugins' widgets can
// target them with type checking. See plugins/company/index.d.ts.
declare module "@medusajs/admin-shared" {
  interface InjectionZoneRegistry {
    "quote.list": true
    "quote.details": true
    "quote.details.side": true
  }
}

export {}
