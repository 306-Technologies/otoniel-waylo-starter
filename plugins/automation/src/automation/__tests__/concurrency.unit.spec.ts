import { forEachLimited } from "../concurrency"

describe("forEachLimited", () => {
  it("never runs more than the limit at once and runs every item", async () => {
    let running = 0
    let peak = 0
    const done: number[] = []
    await forEachLimited([1, 2, 3, 4, 5, 6, 7], 3, async (item) => {
      running += 1
      peak = Math.max(peak, running)
      await new Promise((resolve) => setTimeout(resolve, 5))
      done.push(item)
      running -= 1
    })
    expect(peak).toBe(3)
    expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it("starts nothing after the deadline", async () => {
    const { started } = await forEachLimited([1, 2, 3], 1, async () => undefined, { deadline: Date.now() - 1 })
    expect(started).toBe(0)
  })
})
