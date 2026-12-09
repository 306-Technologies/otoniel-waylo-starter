export type AcceptEnvironment = "sandbox" | "production"

export type AcceptConfig = {
  environment: AcceptEnvironment
  apiLoginId: string
  clientKey: string
}

export type CardDetails = {
  cardNumber: string
  month: string
  year: string
  cardCode: string
  zip: string
}

export type BankAccountType = "checking" | "savings" | "businessChecking"

export type BankDetails = {
  nameOnAccount: string
  routingNumber: string
  accountNumber: string
  accountType: BankAccountType
}

export type OpaqueData = { data_descriptor: string; data_value: string }

type AcceptResponse = {
  messages?: { resultCode?: string; message?: { code?: string; text?: string }[] }
  opaqueData?: { dataDescriptor?: string; dataValue?: string }
}

type SecureData = {
  authData: { clientKey: string; apiLoginID: string }
  cardData?: { cardNumber: string; month: string; year: string; cardCode: string; zip?: string }
  bankData?: BankDetails
}

declare global {
  interface Window {
    Accept?: { dispatchData(secureData: SecureData, callback: (response: AcceptResponse) => void): void }
  }
}

const SCRIPT_URLS: Record<AcceptEnvironment, string> = {
  sandbox: "https://jstest.authorize.net/v1/Accept.js",
  production: "https://js.authorize.net/v1/Accept.js",
}

type PublicEnv = Partial<Record<string, string | boolean | undefined>>

export function acceptConfig(env: PublicEnv = import.meta.env): AcceptConfig | null {
  const apiLoginId = env.NEXT_PUBLIC_AUTHORIZE_NET_API_LOGIN_ID
  const clientKey = env.NEXT_PUBLIC_AUTHORIZE_NET_CLIENT_KEY
  const environment = env.NEXT_PUBLIC_AUTHORIZE_NET_ENVIRONMENT || "sandbox"
  if (typeof apiLoginId !== "string" || !apiLoginId || typeof clientKey !== "string" || !clientKey) {
    return null
  }
  if (environment !== "sandbox" && environment !== "production") return null
  return { environment, apiLoginId, clientKey }
}

export function opaqueDataFrom(response: AcceptResponse): OpaqueData {
  const descriptor = response.opaqueData?.dataDescriptor
  const value = response.opaqueData?.dataValue
  if (response.messages?.resultCode === "Ok" && descriptor && value) {
    return { data_descriptor: descriptor, data_value: value }
  }
  const message = response.messages?.message?.[0]?.text
  throw new Error(message || "Your payment details couldn't be checked. Try again.")
}

let loading: Promise<void> | null = null

function loadAcceptJs(environment: AcceptEnvironment): Promise<void> {
  if (window.Accept) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script")
    script.src = SCRIPT_URLS[environment]
    script.charset = "utf-8"
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => {
      loading = null
      script.remove()
      reject(new Error("The payment form couldn't load. Check your connection and try again."))
    }
    document.head.appendChild(script)
  })
  return loading
}

export async function tokenize(
  config: AcceptConfig,
  details: { card: CardDetails } | { bank: BankDetails }
): Promise<OpaqueData> {
  await loadAcceptJs(config.environment)
  const accept = window.Accept
  if (!accept) throw new Error("The payment form couldn't load. Try again.")

  const secureData: SecureData = {
    authData: { clientKey: config.clientKey, apiLoginID: config.apiLoginId },
    ...("card" in details
      ? {
          cardData: {
            cardNumber: details.card.cardNumber.replace(/\D/g, ""),
            month: details.card.month.padStart(2, "0"),
            year: details.card.year,
            cardCode: details.card.cardCode,
            ...(details.card.zip ? { zip: details.card.zip } : {}),
          },
        }
      : {
          bankData: {
            ...details.bank,
            routingNumber: details.bank.routingNumber.replace(/\D/g, ""),
            accountNumber: details.bank.accountNumber.replace(/\D/g, ""),
          },
        }),
  }

  return new Promise<OpaqueData>((resolve, reject) => {
    accept.dispatchData(secureData, (response) => {
      try {
        resolve(opaqueDataFrom(response))
      } catch (error) {
        reject(error)
      }
    })
  })
}

export function achConsentText(storeName: string, amount: string): string {
  return `I authorize ${storeName} to debit the bank account above once for ${amount} for this order, on or after today. I can revoke this authorization by contacting ${storeName} before the debit is processed.`
}
