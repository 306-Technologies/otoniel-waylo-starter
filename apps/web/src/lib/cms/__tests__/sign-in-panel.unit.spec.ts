import { describe, expect, it } from "vitest"

import { DEFAULT_SIGN_IN_PANEL, parseSignInPanel } from "../sign-in-panel"
import { MEDIA_ORIGIN, image } from "./fixtures"

const options = { mediaOrigin: MEDIA_ORIGIN, production: true }
const saved = { updatedAt: "2026-12-08T00:00:00.000Z" }

describe("parseSignInPanel", () => {
  it("keeps the image, quote and benefits", () => {
    const photo = image({ id: 1, url: `${MEDIA_ORIGIN}/panel.jpg` })
    const panel = parseSignInPanel(
      {
        ...saved,
        image: photo,
        quote: "  Ordering is easy now.  ",
        quoteName: "Sam Lee",
        quoteRole: "Buyer, Acme",
        benefits: [{ text: "Net 30" }, { text: " " }, { text: "Approvals" }],
      },
      options
    )
    expect(panel.image?.url).toBe(photo.url)
    expect(panel.quote).toEqual({
      text: "Ordering is easy now.",
      name: "Sam Lee",
      role: "Buyer, Acme",
    })
    expect(panel.benefits).toEqual(["Net 30", "Approvals"])
  })

  it("gives the built-in panel until the global is first saved", () => {
    expect(parseSignInPanel({ quote: null, benefits: [] }, options)).toBe(
      DEFAULT_SIGN_IN_PANEL
    )
    expect(parseSignInPanel(null, options)).toBe(DEFAULT_SIGN_IN_PANEL)
  })

  it("hides what the editor left empty", () => {
    const panel = parseSignInPanel(
      { ...saved, image: null, quote: "", quoteName: "Sam", benefits: [] },
      options
    )
    expect(panel).toEqual({ image: null, quote: null, benefits: [] })
  })

  it("drops an image from another origin and caps the benefits", () => {
    const panel = parseSignInPanel(
      {
        ...saved,
        image: image({ id: 2, url: "https://elsewhere.test/x.jpg" }),
        quote: "Hi",
        benefits: ["a", "b", "c", "d"].map((text) => ({ text })),
      },
      options
    )
    expect(panel.image).toBeNull()
    expect(panel.quote).toEqual({ text: "Hi", name: null, role: null })
    expect(panel.benefits).toEqual(["a", "b", "c"])
  })
})
