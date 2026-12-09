import { createServer, type Server } from "node:http"
import { fetchImage, isPrivateAddress, sniffImage } from "../fetch-image"

const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex")
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

describe("sniffImage", () => {
  it("knows images by their first bytes and refuses SVG", () => {
    expect(sniffImage(PNG)).toEqual({ mimeType: "image/png", extension: "png" })
    expect(sniffImage(Buffer.from("ffd8ffe0", "hex"))).toEqual({ mimeType: "image/jpeg", extension: "jpg" })
    expect(sniffImage(Buffer.from("RIFF0000WEBPVP8 "))).toEqual({ mimeType: "image/webp", extension: "webp" })
    expect(sniffImage(SVG)).toBeNull()
  })
})

describe("isPrivateAddress", () => {
  it("refuses private, loopback, metadata and IPv4-mapped addresses", () => {
    for (const address of ["127.0.0.1", "10.1.2.3", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "::ffff:127.0.0.1", "fe80::1"]) {
      expect(isPrivateAddress(address)).toBe(true)
    }
    expect(isPrivateAddress("93.184.216.34")).toBe(false)
    expect(isPrivateAddress("2606:4700::1111")).toBe(false)
  })
})

describe("fetchImage", () => {
  let server: Server
  let base: string

  beforeAll(async () => {
    server = createServer((req, res) => {
      const path = req.url ?? "/"
      if (path === "/image.png") {
        res.writeHead(200, { "content-type": "image/png" }).end(PNG)
      } else if (path === "/fake.png") {
        res.writeHead(200, { "content-type": "image/png" }).end(SVG)
      } else if (path === "/huge.png") {
        res.writeHead(200, { "content-type": "image/png" })
        res.end(Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)]))
      } else if (path === "/drip.png") {
        res.writeHead(200, { "content-type": "image/png" })
        const timer = setInterval(() => res.write(Buffer.from([0])), 100)
        res.on("close", () => clearInterval(timer))
      } else if (path.startsWith("/hop/")) {
        const hop = Number(path.slice(5))
        res.writeHead(302, { location: hop >= 5 ? "/image.png" : `/hop/${hop + 1}` }).end()
      } else {
        res.writeHead(404).end()
      }
    })
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
    const address = server.address()
    if (!address || typeof address === "string") {
      throw new Error("The test server has no port")
    }
    base = `http://127.0.0.1:${address.port}`
  })

  afterAll(() => new Promise((resolve) => server.close(resolve)))

  const dev = { allowPrivate: true, production: false }

  it("downloads an image and follows a short redirect", async () => {
    await expect(fetchImage(`${base}/image.png`, dev)).resolves.toMatchObject({ mimeType: "image/png", extension: "png" })
    await expect(fetchImage(`${base}/hop/3`, dev)).resolves.toMatchObject({ extension: "png" })
  })

  it("refuses SVG, oversized files and long redirect chains", async () => {
    await expect(fetchImage(`${base}/fake.png`, dev)).rejects.toThrow("isn't a JPEG, PNG, WebP, GIF or AVIF")
    await expect(fetchImage(`${base}/huge.png`, dev)).rejects.toThrow("larger than 10 MB")
    await expect(fetchImage(`${base}/hop/1`, dev)).rejects.toThrow("redirected too many times")
  })

  it("refuses local addresses unless allowed, and http in production", async () => {
    await expect(fetchImage(`${base}/image.png`, { allowPrivate: false, production: false })).rejects.toThrow("private or local")
    for (const url of ["http://localhost:1/image.png", "http://[::1]/image.png", "http://[::ffff:7f00:1]/image.png", "http://10.0.0.1/image.png"]) {
      await expect(fetchImage(url, { allowPrivate: false, production: false })).rejects.toThrow("private or local")
    }
    await expect(fetchImage(`${base}/image.png`, { allowPrivate: true, production: true })).rejects.toThrow("must be https")
  })

  it("bounds the whole download by its deadline, however slowly the bytes come", async () => {
    const started = Date.now()
    await expect(fetchImage(`${base}/drip.png`, { ...dev, timeoutMs: 600 })).rejects.toThrow("longer than 20 seconds")
    expect(Date.now() - started).toBeLessThan(3000)
  })
})
