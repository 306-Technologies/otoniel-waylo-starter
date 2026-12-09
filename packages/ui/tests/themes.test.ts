import assert from "node:assert/strict"
import { test } from "node:test"
import {
  DEFAULT_THEME,
  brandForeground,
  parseBrandColour,
  parseTheme,
} from "../src/lib/themes.ts"

test("accepts 6-digit hex and lowercases it", () => {
  assert.equal(parseBrandColour("#F26B1D"), "#f26b1d")
  assert.equal(parseBrandColour("  #2563eb "), "#2563eb")
})

test("expands 3-digit hex", () => {
  assert.equal(parseBrandColour("#0aF"), "#00aaff")
})

test("rejects anything that isn't a hex colour", () => {
  for (const value of [
    "",
    "f26b1d",
    "#f26b1",
    "#f26b1d80",
    "red",
    "rgb(0 0 0)",
    "#fff; background: url(x)",
    "var(--x)",
    null,
    undefined,
    42,
  ]) {
    assert.equal(parseBrandColour(value), null, String(value))
  }
})

test("brand text is white on dark brands and black on light ones", () => {
  assert.equal(brandForeground("#111315"), "#ffffff")
  assert.equal(brandForeground("#2563eb"), "#ffffff")
  assert.equal(brandForeground("#15803d"), "#ffffff")
  assert.equal(brandForeground("#facc15"), "#000000")
  assert.equal(brandForeground("#ffffff"), "#000000")
  // Default orange sits just above the switch (OKLab L ~0.68).
  assert.equal(brandForeground("#f26b1d"), "#000000")
})

test("parseTheme keeps known values and validates the brand", () => {
  assert.deepEqual(
    parseTheme({ preset: "ocean", mode: "dark", brandColour: "#0AF" }),
    { preset: "ocean", mode: "dark", brand: "#00aaff" },
  )
})

test("parseTheme falls back to defaults for unknown input", () => {
  assert.deepEqual(parseTheme(null), DEFAULT_THEME)
  assert.deepEqual(parseTheme("x"), DEFAULT_THEME)
  assert.deepEqual(
    parseTheme({ preset: "neon", mode: "dim", brandColour: "red" }),
    DEFAULT_THEME,
  )
})
