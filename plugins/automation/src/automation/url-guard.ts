import type { LookupAddress } from "node:dns"
import { lookup } from "node:dns/promises"
import { BlockList, isIP } from "node:net"

export type UrlCheck = { ok: true; url: URL } | { ok: false; reason: string }

const PRIVATE_V4: [string, number][] = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
]

// Includes every range that embeds an IPv4 address (mapped, compatible,
// NAT64, 6to4, Teredo), so `[::ffff:7f00:1]` can't stand in for 127.0.0.1.
const PRIVATE_V6: [string, number][] = [
  ["::", 96],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 32],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
]

// Two lists: a BlockList also matches IPv4 addresses against IPv6 rules
// (as ::ffff:a.b.c.d), so one list would block every IPv4 address.
const blockList = (ranges: [string, number][], type: "ipv4" | "ipv6"): BlockList => {
  const list = new BlockList()
  for (const [base, bits] of ranges) {
    list.addSubnet(base, bits, type)
  }
  return list
}

const BLOCKED_V4 = blockList(PRIVATE_V4, "ipv4")
const BLOCKED_V6 = blockList(PRIVATE_V6, "ipv6")

export function isPrivateAddress(address: string): boolean {
  const version = isIP(address)
  if (version === 4) {
    return BLOCKED_V4.check(address, "ipv4")
  }
  if (version === 6) {
    return BLOCKED_V6.check(address, "ipv6")
  }
  return true
}

export type Resolver = (hostname: string) => Promise<string[]>

const LOOKUP_TIMEOUT_MS = 5_000

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
  Promise.race([
    promise,
    new Promise<T>((_resolve, reject) => setTimeout(() => reject(new Error("DNS lookup timed out")), ms).unref()),
  ])

const resolveAll: Resolver = async (hostname) =>
  (await withTimeout(lookup(hostname, { all: true, verbatim: true }), LOOKUP_TIMEOUT_MS)).map(
    (entry) => entry.address
  )

// Merchants choose where automations send store data, so outbound URLs are
// https and public only: no localhost, private ranges or cloud metadata.
// AUTOMATION_ALLOW_PRIVATE_URLS=true lifts this for local development.
export async function checkOutboundUrl(
  raw: string,
  { allowPrivate = false, resolve = resolveAll }: { allowPrivate?: boolean; resolve?: Resolver } = {}
): Promise<UrlCheck> {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return { ok: false, reason: "The URL isn't valid." }
  }
  if (url.username || url.password) {
    return { ok: false, reason: "The URL can't carry a username or password." }
  }
  if (allowPrivate) {
    return url.protocol === "https:" || url.protocol === "http:"
      ? { ok: true, url }
      : { ok: false, reason: "The URL must use https." }
  }
  if (url.protocol !== "https:") {
    return { ok: false, reason: "The URL must use https." }
  }
  const host = url.hostname.replace(/^\[|\]$/g, "")
  let addresses: string[]
  try {
    addresses = isIP(host) ? [host] : await resolve(host)
  } catch {
    return { ok: false, reason: "The URL's host can't be resolved." }
  }
  if (!addresses.length || addresses.some(isPrivateAddress)) {
    return { ok: false, reason: "The URL points at a private or local address." }
  }
  return { ok: true, url }
}

type LookupCallback = (error: Error | null, address: string | LookupAddress[], family?: number) => void

// For http.request: resolves and checks in one step, so the request connects
// to an address that passed the check (no DNS rebinding in between).
export function guardedLookup(
  hostname: string,
  options: { all?: boolean },
  callback: LookupCallback
): void {
  resolveAll(hostname).then(
    (addresses) => {
      if (!addresses.length || addresses.some(isPrivateAddress)) {
        callback(new Error("The URL points at a private or local address."), [])
        return
      }
      const entries = addresses.map((address) => ({ address, family: isIP(address) }))
      if (options.all) {
        callback(null, entries)
      } else {
        callback(null, entries[0].address, entries[0].family)
      }
    },
    (error: unknown) => callback(error instanceof Error ? error : new Error(String(error)), [])
  )
}

// Never in production, whatever the env says.
export const allowPrivateUrls = (): boolean =>
  process.env.AUTOMATION_ALLOW_PRIVATE_URLS === "true" && process.env.NODE_ENV !== "production"
