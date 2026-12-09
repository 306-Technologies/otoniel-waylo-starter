// Admin injection zones the company pages expose, so other plugins'
// widgets (approvals, quotes, credit) can target them with type checking.
// Medusa's documented pattern: augment InjectionZoneRegistry and ship this
// file as the package's types entry. No ".before"/".after" zones: the layout
// composer handles ordering itself.
declare module "@medusajs/admin-shared" {
  interface InjectionZoneRegistry {
    "company.list": true
    "company.details": true
    "company.details.side": true
  }
}

export {}
