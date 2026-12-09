// Admin injection zones the approval pages expose, so other plugins' widgets
// can target them with type checking. See plugins/company/index.d.ts.
declare module "@medusajs/admin-shared" {
  interface InjectionZoneRegistry {
    "approval_request.list": true
    "approval_request.details": true
    "approval_request.details.side": true
  }
}

export {}
