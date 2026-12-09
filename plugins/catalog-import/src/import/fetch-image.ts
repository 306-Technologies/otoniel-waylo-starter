import type { LookupAddress } from "node:dns"
import { lookup } from "node:dns/promises"
import http from "node:http"
import https from "node:https"
import { BlockList, isIP } from "node:net"

// The same ranges as the automation plugin's url-guard: private, loopback, link-local (cloud metadata), CGNAT,
// documentation, multicast and reserved, and every IPv6 range that embeds an IPv4 address.
const PRIVATE_V4: [string, number][] = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
]
const PRIVATE_V6: [string, number][] = [
  ["::", 96], ["::ffff:0:0", 96], ["64:ff9b::", 96], ["64:ff9b:1::", 48], ["100::", 64], ["2001::", 32],
  ["2001:db8::", 32], ["2002::", 16], ["fc00::", 7], ["fe80::", 10], ["fec0::", 10], ["ff00::", 8],
]

// Two lists: a BlockList matches IPv4 addresses against IPv6 rules too, so one list would block every IPv4 address.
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

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024
const TIMEOUT_MS = 20_000
const MAX_REDIRECTS = 3

export class ImageError extends Error {}

type LookupCallback = (error: Error | null, address: string | LookupAddress[], family?: number) => void

// Resolves and checks in one step, so the request connects to the address that passed (no DNS rebinding between).
function guardedLookup(hostname: string, options: { all?: boolean }, callback: LookupCallback): void {
  lookup(hostname, { all: true, verbatim: true }).then(
    (entries) => {
      if (!entries.length || entries.some(({ address }) => isPrivateAddress(address))) {
        callback(new ImageError("The image's address is private or local"), [])
        return
      }
      if (options.all) {
        callback(null, entries)
      } else {
        callback(null, entries[0].address, entries[0].family)
      }
    },
    () => callback(new ImageError("The image's host can't be resolved"), []),
  )
}

const SIGNATURES: { mimeType: string; extension: string; matches: (bytes: Buffer) => boolean }[] = [
  { mimeType: "image/jpeg", extension: "jpg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mimeType: "image/png", extension: "png", matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mimeType: "image/gif", extension: "gif", matches: (b) => ["GIF87a", "GIF89a"].includes(b.subarray(0, 6).toString("latin1")) },
  { mimeType: "image/webp", extension: "webp", matches: (b) => b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP" },
  { mimeType: "image/avif", extension: "avif", matches: (b) => b.subarray(4, 8).toString("latin1") === "ftyp" && ["avif", "avis"].includes(b.subarray(8, 12).toString("latin1")) },
]

// Identified by its first bytes, never by Content-Type. SVG and everything else is refused: SVG can carry script.
export function sniffImage(bytes: Buffer): { mimeType: string; extension: string } | null {
  const match = SIGNATURES.find((signature) => signature.matches(bytes))
  return match ? { mimeType: match.mimeType, extension: match.extension } : null
}

export type FetchedImage = { bytes: Buffer; mimeType: string; extension: string }

type Hop = { status: number; location: string | null; bytes: Buffer }

function get(url: URL, allowPrivate: boolean, signal: AbortSignal): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const transport = url.protocol === "https:" ? https : http
    // agent: false — no pooled socket another caller could have opened to an unchecked address.
    const request = transport.get(
      url,
      { lookup: allowPrivate ? undefined : guardedLookup, agent: false, signal, headers: { accept: "image/*" } },
      (response) => {
        const status = response.statusCode ?? 0
        if (status !== 200) {
          response.destroy()
          resolve({ status, location: status >= 300 && status < 400 ? (response.headers.location ?? null) : null, bytes: Buffer.alloc(0) })
          return
        }
        if (Number(response.headers["content-length"]) > MAX_IMAGE_BYTES) {
          response.destroy()
          reject(new ImageError("The image is larger than 10 MB"))
          return
        }
        const chunks: Buffer[] = []
        let size = 0
        response.on("data", (chunk: Buffer) => {
          size += chunk.length
          if (size > MAX_IMAGE_BYTES) {
            response.destroy()
            reject(new ImageError("The image is larger than 10 MB"))
            return
          }
          chunks.push(chunk)
        })
        response.on("end", () => resolve({ status, location: null, bytes: Buffer.concat(chunks) }))
        response.on("error", () =>
          reject(new ImageError(signal.aborted ? "The image took longer than 20 seconds" : "The image download broke off")),
        )
      },
    )
    request.on("error", (error) => {
      if (signal.aborted) {
        reject(new ImageError("The image took longer than 20 seconds"))
      } else {
        reject(error instanceof ImageError ? error : new ImageError("The image couldn't be downloaded"))
      }
    })
  })
}

// https only (plain http outside production), at most 3 redirects each checked again, 10 MB, and 20 seconds in total
// across every hop (ADR 0022).
export async function fetchImage(
  raw: string,
  options: { allowPrivate: boolean; production: boolean; timeoutMs?: number },
): Promise<FetchedImage> {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new ImageError("The image URL isn't valid")
  }
  const signal = AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS)
  for (let redirects = 0; ; redirects += 1) {
    const allowed = url.protocol === "https:" || (url.protocol === "http:" && !options.production)
    if (!allowed || url.username || url.password) {
      throw new ImageError("The image URL must be https, with no user name or password")
    }
    const host = url.hostname.replace(/^\[|\]$/g, "")
    if (!options.allowPrivate && isIP(host) && isPrivateAddress(host)) {
      throw new ImageError("The image's address is private or local")
    }
    const { status, location, bytes } = await get(url, options.allowPrivate, signal)
    if (status === 200) {
      const kind = sniffImage(bytes)
      if (!kind) {
        throw new ImageError("The file isn't a JPEG, PNG, WebP, GIF or AVIF image")
      }
      return { bytes, ...kind }
    }
    if (!location) {
      throw new ImageError(`The image answered ${status}`)
    }
    if (redirects >= MAX_REDIRECTS) {
      throw new ImageError("The image redirected too many times")
    }
    url = new URL(location, url)
  }
}

// Never in production, whatever the env says.
export const allowPrivateImages = (): boolean =>
  process.env.IMPORT_ALLOW_PRIVATE_IMAGES === "true" && process.env.NODE_ENV !== "production"
