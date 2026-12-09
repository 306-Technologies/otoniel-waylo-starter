import assert from "node:assert/strict"
import { test } from "node:test"
import { formatAddressLines } from "../dist/index.js"

test("formats a full address as lines with the country name", () => {
  assert.deepEqual(
    formatAddressLines({
      first_name: "Olive",
      last_name: "Owner",
      company: "Acme",
      address_1: "1 Main St",
      address_2: "Suite 4",
      city: "Saskatoon",
      province: "SK",
      postal_code: "S7K 1A1",
      country_code: "ca",
    }),
    ["Olive Owner", "Acme", "1 Main St, Suite 4", "Saskatoon, SK, S7K 1A1", "Canada"]
  )
})

test("skips empty parts and keeps unknown country codes as entered", () => {
  assert.deepEqual(
    formatAddressLines({ first_name: "", address_1: "1 Main St", city: "Oslo", country_code: "aa" }),
    ["1 Main St", "Oslo", "AA"]
  )
  assert.deepEqual(formatAddressLines({}), [])
})
