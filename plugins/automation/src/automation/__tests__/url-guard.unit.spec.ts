import { checkOutboundUrl, isPrivateAddress } from "../url-guard"

const resolveTo = (...addresses: string[]) => async () => addresses

describe("outbound URL guard", () => {
  it.each([
    "127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0",
    "::1", "fd00::1", "fe80::1", "fec0::1", "::ffff:10.0.0.1", "::ffff:7f00:1", "::ffff:a9fe:a9fe",
    "::7f00:1", "64:ff9b::a9fe:a9fe", "2002:7f00:1::1", "2001:0:4136:e378::1",
  ])(
    "treats %s as private",
    (address) => expect(isPrivateAddress(address)).toBe(true)
  )

  it.each(["8.8.8.8", "172.32.0.1", "2606:4700::1111"])("treats %s as public", (address) =>
    expect(isPrivateAddress(address)).toBe(false)
  )

  it("allows a public https URL", async () => {
    expect((await checkOutboundUrl("https://hooks.example.com/x", { resolve: resolveTo("93.184.216.34") })).ok).toBe(true)
  })

  it("refuses http, credentials, private hosts and hosts resolving to private addresses", async () => {
    expect((await checkOutboundUrl("http://hooks.example.com", { resolve: resolveTo("93.184.216.34") })).ok).toBe(false)
    expect((await checkOutboundUrl("https://user:pass@hooks.example.com", { resolve: resolveTo("93.184.216.34") })).ok).toBe(false)
    expect((await checkOutboundUrl("https://169.254.169.254/latest/meta-data")).ok).toBe(false)
    expect((await checkOutboundUrl("https://[::1]:8080/")).ok).toBe(false)
    expect((await checkOutboundUrl("https://[::ffff:127.0.0.1]/")).ok).toBe(false)
    expect((await checkOutboundUrl("https://[::ffff:a9fe:a9fe]/latest/meta-data")).ok).toBe(false)
    expect((await checkOutboundUrl("https://internal.example.com", { resolve: resolveTo("93.184.216.34", "10.0.0.5") })).ok).toBe(false)
    expect((await checkOutboundUrl("not a url")).ok).toBe(false)
  })

  it("allows local http only when private URLs are allowed", async () => {
    expect((await checkOutboundUrl("http://localhost:4000/hook", { allowPrivate: true })).ok).toBe(true)
    expect((await checkOutboundUrl("ftp://localhost/hook", { allowPrivate: true })).ok).toBe(false)
  })
})
