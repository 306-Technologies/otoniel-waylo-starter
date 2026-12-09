import { cmsSyncConfig } from "../config"

describe("cmsSyncConfig", () => {
  it("is off without CMS_SYNC_URL", () => {
    expect(cmsSyncConfig({})).toBeNull()
    expect(cmsSyncConfig({ CMS_SYNC_URL: " " })).toBeNull()
  })

  it("needs the key, an http(s) URL, and https in production", () => {
    expect(() =>
      cmsSyncConfig({ CMS_SYNC_URL: "https://cms.example.test" }),
    ).toThrow("CMS_SYNC_API_KEY")
    expect(() =>
      cmsSyncConfig({
        CMS_SYNC_URL: "ftp://cms.example.test",
        CMS_SYNC_API_KEY: "k",
      }),
    ).toThrow("http(s)")
    expect(() =>
      cmsSyncConfig({
        CMS_SYNC_URL: "http://cms.example.test",
        CMS_SYNC_API_KEY: "k",
        NODE_ENV: "production",
      }),
    ).toThrow("https")
    expect(() =>
      cmsSyncConfig({
        CMS_SYNC_URL: "http://cms.internal",
        CMS_SYNC_API_KEY: "k",
      }),
    ).toThrow("https")
    expect(
      cmsSyncConfig({
        CMS_SYNC_URL: "http://cms.internal",
        CMS_SYNC_API_KEY: "k",
        CMS_SYNC_ALLOW_HTTP: "true",
      })?.url.host,
    ).toBe("cms.internal")
    expect(() =>
      cmsSyncConfig({
        CMS_SYNC_URL: "http://localhost:8001",
        CMS_SYNC_API_KEY: "k",
        CMS_SYNC_ALLOW_HTTP: "true",
        NODE_ENV: "production",
      }),
    ).toThrow("https")
    expect(
      cmsSyncConfig({
        CMS_SYNC_URL: "http://localhost:8001",
        CMS_SYNC_API_KEY: "k",
      })?.url.host,
    ).toBe("localhost:8001")
  })

  it("refuses a key or URL that would leak into error messages", () => {
    for (const apiKey of ["abc\ndef", "abc def", "kéy"]) {
      expect(() =>
        cmsSyncConfig({
          CMS_SYNC_URL: "https://cms.example.test",
          CMS_SYNC_API_KEY: apiKey,
        }),
      ).toThrow("printable ASCII")
    }
    for (const url of [
      "https://u:p@cms.example.test",
      "https://cms.example.test/?a=1",
      "https://cms.example.test/#x",
    ]) {
      expect(() =>
        cmsSyncConfig({ CMS_SYNC_URL: url, CMS_SYNC_API_KEY: "k" }),
      ).toThrow("credentials")
    }
    expect(() =>
      cmsSyncConfig({ CMS_SYNC_URL: "not a url", CMS_SYNC_API_KEY: "k" }),
    ).toThrow("not a valid URL")
    expect(() =>
      cmsSyncConfig({
        CMS_SYNC_URL: "https://cms.example.test/cms",
        CMS_SYNC_API_KEY: "k",
      }),
    ).toThrow("no path")
  })
})
