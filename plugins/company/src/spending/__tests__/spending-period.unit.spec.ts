import { getSpendingWindow } from "../spending-period"

const newYork = { timeZone: "America/New_York", weekStart: "monday" } as const

const window = (
  period: Parameters<typeof getSpendingWindow>[0],
  now: string,
  options: Parameters<typeof getSpendingWindow>[2] = newYork
) => {
  const result = getSpendingWindow(period, new Date(now), options)

  return result && [result.start.toISOString(), result.end.toISOString()]
}

describe("getSpendingWindow", () => {
  it("has no window for none", () => {
    expect(window("none", "2026-10-27T12:00:00Z")).toBeNull()
  })

  it("starts a day at local midnight, not UTC midnight", () => {
    expect(window("daily", "2026-10-27T03:59:59Z")).toEqual([
      "2026-10-26T04:00:00.000Z",
      "2026-10-27T04:00:00.000Z",
    ])
    expect(window("daily", "2026-10-27T04:00:00Z")).toEqual([
      "2026-10-27T04:00:00.000Z",
      "2026-10-28T04:00:00.000Z",
    ])
  })

  it("starts weeks on the configured day", () => {
    // Sunday 1 Nov 2026, 11pm in New York.
    const sundayNight = "2026-11-02T04:00:00Z"

    expect(window("weekly", sundayNight)).toEqual([
      "2026-10-26T04:00:00.000Z",
      "2026-11-02T05:00:00.000Z",
    ])
    expect(
      window("weekly", sundayNight, { ...newYork, weekStart: "sunday" })
    ).toEqual(["2026-11-01T04:00:00.000Z", "2026-11-08T05:00:00.000Z"])
  })

  it("resets a month at the boundary in the zone", () => {
    expect(window("monthly", "2026-11-01T03:59:59Z")).toEqual([
      "2026-10-01T04:00:00.000Z",
      "2026-11-01T04:00:00.000Z",
    ])
    expect(window("monthly", "2026-11-01T04:00:00Z")).toEqual([
      "2026-11-01T04:00:00.000Z",
      "2026-12-01T05:00:00.000Z",
    ])
  })

  it("uses calendar quarters and years, rolling over December", () => {
    expect(window("quarterly", "2026-12-31T12:00:00Z")).toEqual([
      "2026-10-01T04:00:00.000Z",
      "2027-01-01T05:00:00.000Z",
    ])
    expect(window("yearly", "2027-01-01T04:59:59Z")).toEqual([
      "2026-01-01T05:00:00.000Z",
      "2027-01-01T05:00:00.000Z",
    ])
  })

  it("works east of UTC", () => {
    const kolkata = { timeZone: "Asia/Kolkata", weekStart: "monday" } as const

    expect(window("monthly", "2026-10-31T18:30:00Z", kolkata)).toEqual([
      "2026-10-31T18:30:00.000Z",
      "2026-11-30T18:30:00.000Z",
    ])
  })
})
