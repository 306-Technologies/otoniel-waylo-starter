// Runs `task` over `items` with at most `limit` running at once. Items not started by
// `deadline` are skipped and left for the next run.
export async function forEachLimited<T>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<void>,
  { deadline }: { deadline?: number } = {},
): Promise<{ started: number }> {
  let next = 0
  const worker = async () => {
    while (
      next < items.length &&
      (deadline === undefined || Date.now() < deadline)
    ) {
      const item = items[next]
      next += 1
      await task(item)
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  )
  return { started: next }
}
