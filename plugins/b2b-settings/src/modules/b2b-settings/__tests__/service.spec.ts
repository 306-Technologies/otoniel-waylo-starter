import { moduleIntegrationTestRunner } from "@medusajs/test-utils"
import { B2B_SETTINGS_MODULE } from ".."
import B2BSetting from "../models/b2b-setting"
import type B2BSettingsModuleService from "../service"

jest.setTimeout(60 * 1000)

moduleIntegrationTestRunner<B2BSettingsModuleService>({
  moduleName: B2B_SETTINGS_MODULE,
  moduleModels: [B2BSetting],
  resolve: "./src/modules/b2b-settings",
  testSuite: ({ service }) => {
    describe("B2BSettingsModuleService", () => {
      it("stores a setting override", async () => {
        const created = await service.createB2BSettings({
          key: "quote.enabled",
          value: false,
        })

        const [stored] = await service.listB2BSettings({ key: "quote.enabled" })

        expect(stored?.id).toBe(created.id)
        expect(stored?.value).toBe(false)
      })

      it("allows one row per key", async () => {
        await service.createB2BSettings({ key: "quote.validity_days", value: 14 })

        await expect(
          service.createB2BSettings({ key: "quote.validity_days", value: 21 })
        ).rejects.toThrow()
      })
    })
  },
})
