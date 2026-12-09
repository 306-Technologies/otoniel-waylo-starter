import { describe, expect, it } from "vitest"

import { MEDIA_ORIGIN, image } from "../cms/__tests__/fixtures"
import { DEFAULT_SITE_THEME, iconLinks, parseSiteTheme } from "../theme"

const options = { mediaOrigin: MEDIA_ORIGIN, production: true }

const light = image({
  id: 1,
  url: `${MEDIA_ORIGIN}/light.png`,
  mimeType: "image/png",
})
const dark = image({
  id: 2,
  url: `${MEDIA_ORIGIN}/dark.png`,
  mimeType: "image/png",
})

describe("parseSiteTheme", () => {
  it("keeps both versions of the logo and icon", () => {
    const theme = parseSiteTheme(
      {
        preset: "ocean",
        mode: "system",
        brandColour: "#2563eb",
        logo: { light, dark },
        icon: { light, dark },
      },
      options,
    )
    expect(theme).toMatchObject({
      preset: "ocean",
      mode: "system",
      brand: "#2563eb",
    })
    expect(theme.logo.light?.url).toBe(light.url)
    expect(theme.logo.dark?.url).toBe(dark.url)
    expect(theme.icon.light?.url).toBe(light.url)
    expect(theme.icon.dark?.url).toBe(dark.url)
  })

  it("uses the one version given for both modes", () => {
    const onlyLight = parseSiteTheme({ logo: { light, dark: null } }, options)
    expect(onlyLight.logo.dark?.url).toBe(light.url)
    const onlyDark = parseSiteTheme({ icon: { light: null, dark } }, options)
    expect(onlyDark.icon.light?.url).toBe(dark.url)
  })

  it("drops images from another origin, of another type, or sent as an id", () => {
    for (const bad of [
      image({ url: "https://evil.example.com/logo.png" }),
      image({ mimeType: "image/svg+xml" }),
      42,
      null,
    ]) {
      const theme = parseSiteTheme({ logo: { light: bad, dark: bad } }, options)
      expect(theme.logo).toEqual({ light: null, dark: null })
    }
  })

  it("falls back to the good version when the other fails the checks", () => {
    const theme = parseSiteTheme(
      {
        logo: { light: image({ url: "https://evil.example.com/x.png" }), dark },
      },
      options,
    )
    expect(theme.logo.light?.url).toBe(dark.url)
  })

  it("drops every image when CMS_MEDIA_URL is unset", () => {
    const theme = parseSiteTheme(
      { logo: { light, dark }, icon: { light, dark } },
      { mediaOrigin: undefined, production: true },
    )
    expect(theme.logo.light).toBeNull()
    expect(theme.icon.light).toBeNull()
  })

  it("falls back to the default theme for anything else", () => {
    expect(parseSiteTheme(undefined, options)).toEqual(DEFAULT_SITE_THEME)
    expect(parseSiteTheme("theme", options)).toEqual(DEFAULT_SITE_THEME)
    expect(parseSiteTheme({ logo: "x", icon: [] }, options)).toEqual(
      DEFAULT_SITE_THEME,
    )
  })
})

describe("iconLinks", () => {
  it("has no links without an icon", () => {
    expect(iconLinks(undefined)).toEqual([])
    expect(iconLinks(DEFAULT_SITE_THEME)).toEqual([])
  })

  it("uses the narrowest version, one link when both modes share an image", () => {
    const theme = parseSiteTheme({ icon: { light } }, options)
    expect(iconLinks(theme)).toEqual([
      { rel: "icon", href: `${MEDIA_ORIGIN}/a-400.jpg` },
    ])
  })

  it("gives each colour scheme its own link when the versions differ", () => {
    const theme = parseSiteTheme(
      {
        icon: {
          light,
          dark: image({ id: 2, url: `${MEDIA_ORIGIN}/dark.png`, sizes: {} }),
        },
      },
      options,
    )
    expect(iconLinks(theme)).toEqual([
      {
        rel: "icon",
        href: `${MEDIA_ORIGIN}/a-400.jpg`,
        media: "(prefers-color-scheme: light)",
      },
      {
        rel: "icon",
        href: `${MEDIA_ORIGIN}/dark.png`,
        media: "(prefers-color-scheme: dark)",
      },
    ])
  })
})
