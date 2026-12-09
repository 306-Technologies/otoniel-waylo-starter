import type { SpendingPeriod } from "@waylo-commerce/types"

export type WeekStart = "monday" | "sunday"

export type SpendingWindow = {
  start: Date
  end: Date
}

type LocalDate = { year: number; month: number; day: number }

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

function wallClock(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(instant)
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? ""

  return {
    year: Number(part("year")),
    month: Number(part("month")) - 1,
    day: Number(part("day")),
    hour: Number(part("hour")),
    minute: Number(part("minute")),
    second: Number(part("second")),
    weekday: WEEKDAYS.indexOf(part("weekday")),
  }
}

function offsetMs(instant: Date, timeZone: string) {
  const local = wallClock(instant, timeZone)
  const asUtc = Date.UTC(
    local.year,
    local.month,
    local.day,
    local.hour,
    local.minute,
    local.second
  )

  return asUtc - Math.floor(instant.getTime() / 1000) * 1000
}

// Midnight of a calendar date in the zone, as an instant. Overflowing days or
// months roll over, so { month: 12 } is January of the next year.
function startOfLocalDay({ year, month, day }: LocalDate, timeZone: string) {
  const guess = Date.UTC(year, month, day)
  const first = guess - offsetMs(new Date(guess), timeZone)

  return new Date(guess - offsetMs(new Date(first), timeZone))
}

function bounds(
  period: Exclude<SpendingPeriod, "none">,
  today: LocalDate & { weekday: number },
  weekStart: WeekStart
): [LocalDate, LocalDate] {
  const { year, month, day } = today

  switch (period) {
    case "daily":
      return [today, { year, month, day: day + 1 }]
    case "weekly": {
      const first = weekStart === "monday" ? 1 : 0
      const start = day - ((today.weekday - first + 7) % 7)

      return [
        { year, month, day: start },
        { year, month, day: start + 7 },
      ]
    }
    case "monthly":
      return [
        { year, month, day: 1 },
        { year, month: month + 1, day: 1 },
      ]
    case "quarterly": {
      const first = month - (month % 3)

      return [
        { year, month: first, day: 1 },
        { year, month: first + 3, day: 1 },
      ]
    }
    case "yearly":
      return [
        { year, month: 0, day: 1 },
        { year: year + 1, month: 0, day: 1 },
      ]
  }
}

// The period containing `now`, from midnight to midnight in `timeZone`. Null
// for `none`, which never resets.
export function getSpendingWindow(
  period: SpendingPeriod,
  now: Date,
  { timeZone, weekStart }: { timeZone: string; weekStart: WeekStart }
): SpendingWindow | null {
  if (period === "none") {
    return null
  }

  const [start, end] = bounds(period, wallClock(now, timeZone), weekStart)

  return {
    start: startOfLocalDay(start, timeZone),
    end: startOfLocalDay(end, timeZone),
  }
}
