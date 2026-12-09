import { medusaIntegrationTestRunner } from "@medusajs/test-utils"

jest.setTimeout(60 * 1000)

type SettingsService = {
  listB2BSettings: (filters: Record<string, unknown>) => Promise<unknown[]>
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ getContainer }) => {
    describe("withWayloCommerce", () => {
      it("registers the core b2b-settings module and runs its migrations", async () => {
        const settings = getContainer().resolve<SettingsService>("b2bSettings")

        await expect(settings.listB2BSettings({})).resolves.toEqual([])
      })
    })
  },
})
