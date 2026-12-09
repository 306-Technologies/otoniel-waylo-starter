import { attemptOutcome } from "../attempt"
import { MAX_ATTEMPTS, RETRY_DELAYS_MS } from "../backoff"
import { forEachLimited } from "../concurrency"

const at = new Date("2026-11-12T10:00:00.000Z")

describe("attempt outcomes", () => {
  it("marks a success synced and clears the error", () => {
    expect(attemptOutcome({ ok: true, archived: false }, 2, at)).toEqual({
      status: "synced",
      attempts: 2,
      last_attempt_at: at,
      next_attempt_at: null,
      last_error: null,
    })
  })

  it("retries a retryable failure on the backoff, then fails", () => {
    const failure = {
      ok: false as const,
      retryable: true,
      error: "503",
      missing: [],
    }
    expect(attemptOutcome(failure, 1, at)).toMatchObject({
      status: "retrying",
      next_attempt_at: new Date(at.getTime() + RETRY_DELAYS_MS[0]),
      last_error: "503",
    })
    expect(attemptOutcome(failure, MAX_ATTEMPTS, at)).toMatchObject({
      status: "failed",
      next_attempt_at: null,
    })
  })

  it("fails a permanent failure at once", () => {
    expect(
      attemptOutcome(
        { ok: false, retryable: false, error: "400", missing: [] },
        1,
        at,
      ),
    ).toMatchObject({ status: "failed", next_attempt_at: null })
  })
})

describe("forEachLimited", () => {
  it("runs at most `limit` at once and skips what isn't started by the deadline", async () => {
    let running = 0
    let peak = 0
    const done: number[] = []
    await forEachLimited([1, 2, 3, 4, 5, 6], 2, async (item) => {
      running += 1
      peak = Math.max(peak, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      running -= 1
      done.push(item)
    })
    expect(peak).toBe(2)
    expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6])

    const late: number[] = []
    const { started } = await forEachLimited(
      [1, 2, 3],
      1,
      async (item) => {
        late.push(item)
      },
      { deadline: Date.now() - 1 },
    )
    expect(started).toBe(0)
    expect(late).toEqual([])
  })
})
