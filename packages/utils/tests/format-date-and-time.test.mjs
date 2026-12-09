import assert from "node:assert/strict"
import { test } from "node:test"
import { formatDateAndTime } from "../dist/index.js"

test("formats dates and optional time-only output in the runtime's timezone", () => {
  const date = new Date(1999, 1, 21, 14, 0)
  const timestamp = date.getTime()

  for (const value of [date, date.toISOString(), timestamp]) {
    assert.equal(formatDateAndTime(value), "Feb 21, 1999 at 2:00 pm")
    assert.equal(formatDateAndTime(value, true), "Feb 21, 1999 at 2:00 pm")
    assert.equal(formatDateAndTime(value, false), "2:00 pm")
  }
  assert.equal(date.getTime(), timestamp)
  assert.equal(
    formatDateAndTime(new Date(2024, 1, 29, 0, 5)),
    "Feb 29, 2024 at 12:05 am"
  )
  assert.equal(
    formatDateAndTime(new Date(2024, 1, 29, 12, 0), false),
    "12:00 pm"
  )
  assert.equal(
    formatDateAndTime(new Date(2024, 11, 31, 23, 59)),
    "Dec 31, 2024 at 11:59 pm"
  )
  for (const value of ["not-a-date", "", new Date(NaN), NaN]) {
    assert.throws(() => formatDateAndTime(value), RangeError)
    assert.throws(() => formatDateAndTime(value, false), RangeError)
  }
})
