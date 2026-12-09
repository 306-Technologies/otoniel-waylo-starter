/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly NEXT_PUBLIC_MEDUSA_BACKEND_URL?: string
  readonly NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY?: string
  readonly NEXT_PUBLIC_DEFAULT_REGION?: string
  readonly NEXT_PUBLIC_BASE_URL?: string
  readonly NEXT_PUBLIC_STORE_NAME?: string
  readonly NEXT_PUBLIC_STRIPE_KEY?: string
  readonly NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY?: string
  readonly NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID?: string
  readonly NEXT_PUBLIC_PAYPAL_CLIENT_ID?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
