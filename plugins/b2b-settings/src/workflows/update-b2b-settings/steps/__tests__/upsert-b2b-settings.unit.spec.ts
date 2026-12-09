import { writeB2BSettings, type B2BSettingsWriter } from "../upsert-b2b-settings"

const stored = { id: "b2bset_1", key: "quote.enabled", value: true, updated_by: "user_old" }

function fakeService(createError?: Error, restoreError?: Error) {
  const updateB2BSettings = jest
    .fn()
    .mockResolvedValueOnce([])
    .mockImplementationOnce(async () => {
      if (restoreError) {
        throw restoreError
      }
      return []
    })
  const service = {
    listB2BSettings: jest.fn().mockResolvedValue([stored]),
    updateB2BSettings,
    createB2BSettings: jest.fn(async () => {
      if (createError) {
        throw createError
      }
      return [{ id: "b2bset_2" }]
    }),
  }
  return service
}

const input = {
  settings: { "quote.enabled": false, "quote.validity_days": 14 },
  actor_id: "user_new",
}

describe("writeB2BSettings", () => {
  it("updates existing keys and creates new ones", async () => {
    const service = fakeService()

    const result = await writeB2BSettings(service as unknown as B2BSettingsWriter, input)

    expect(result).toEqual({
      keys: ["quote.enabled", "quote.validity_days"],
      previous: [stored],
      created_ids: ["b2bset_2"],
    })
    expect(service.updateB2BSettings).toHaveBeenCalledTimes(1)
  })

  it("restores the updated rows and rethrows when the create fails", async () => {
    const failure = new Error("create failed")
    const service = fakeService(failure)

    await expect(
      writeB2BSettings(service as unknown as B2BSettingsWriter, input)
    ).rejects.toBe(failure)
    expect(service.updateB2BSettings).toHaveBeenLastCalledWith([
      { id: "b2bset_1", value: true, updated_by: "user_old" },
    ])
  })

  it("keeps the original error and logs when the restore fails too", async () => {
    const failure = new Error("create failed")
    const logger = { error: jest.fn() }
    const service = fakeService(failure, new Error("restore failed"))

    await expect(
      writeB2BSettings(service as unknown as B2BSettingsWriter, input, logger)
    ).rejects.toBe(failure)
    expect(logger.error).toHaveBeenCalledWith(
      expect.stringContaining("quote.enabled"),
      expect.any(Error)
    )
  })
})
