import { healthAfter, PAUSE_AFTER_FAILED_DELIVERIES, pausedNotice, pausedReason } from "../pausing"

describe("healthAfter", () => {
  it("ignores a delivery that will be retried", () => {
    expect(healthAfter(3, "retrying")).toBeNull()
  })

  it("resets the count on a delivery", () => {
    expect(healthAfter(3, "delivered")).toEqual({ consecutive_failures: 0, pause: false })
    expect(healthAfter(0, "delivered")).toBeNull()
  })

  it("counts failed deliveries and pauses at the threshold", () => {
    expect(healthAfter(0, "failed")).toEqual({ consecutive_failures: 1, pause: false })
    expect(healthAfter(PAUSE_AFTER_FAILED_DELIVERIES - 1, "failed")).toEqual({
      consecutive_failures: PAUSE_AFTER_FAILED_DELIVERIES,
      pause: true,
    })
  })
})

describe("pausedReason", () => {
  it("names the count and the last error", () => {
    expect(pausedReason(5, "HTTP 503")).toBe("Paused after 5 deliveries in a row failed. Last error: HTTP 503")
    expect(pausedReason(5, null)).toBe("Paused after 5 deliveries in a row failed.")
  })
})

describe("pausedNotice", () => {
  it("leaves the endpoint's error out of the alert", () => {
    expect(pausedNotice("ERP", 5)).toBe(
      `"ERP" was paused after 5 deliveries in a row failed. Resuming it re-sends the deliveries held while it was paused.`
    )
  })
})
