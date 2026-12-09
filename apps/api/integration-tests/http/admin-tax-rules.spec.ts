import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { seedAccessRolesWorkflow } from "@waylo-commerce/access-control/workflows"
import { createAdminHeaders } from "../helpers/admin-headers"
import { createCheckoutFixture } from "../helpers/checkout-fixture"

jest.setTimeout(120 * 1000)

type ErrorResponse = { status: number; data: { type: string; message: string } }
type TaxRule = {
  id: string
  method: string
  rate: number | null
  amount: number | null
  currency_code: string | null
  volume_tiers: { min_quantity: number; amount: number }[] | null
  applies_to: { product_type_ids?: string[] } | null
}
type TaxLine = { description: string; code: string; rate: number; provider_id: string }
type CartItem = { id: string; tax_lines: TaxLine[]; tax_total: number }
type Cart = { id: string; items: CartItem[]; tax_total: number }

const PROVIDER = "tp_rules_waylo"

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let admin: Record<string, string>
    let fixture: Awaited<ReturnType<typeof createCheckoutFixture>>
    let taxRegionId: string

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response
      )

    const createRule = async (body: Record<string, unknown>): Promise<TaxRule> =>
      (await api.post("/admin/tax-rules", { tax_region_id: taxRegionId, ...body }, { headers: admin })).data.tax_rule

    const store = () => ({ "x-publishable-api-key": fixture.publishableKey })

    const cartWith = async (quantity: number): Promise<Cart> => {
      const created = await api.post(
        "/store/carts",
        {
          region_id: fixture.regionId,
          items: [{ variant_id: fixture.variantId, quantity }],
          shipping_address: { country_code: "us", first_name: "Ann", address_1: "1 Main St", city: "Austin" },
        },
        { headers: store() }
      )
      return created.data.cart
    }

    beforeEach(async () => {
      const container = getContainer()
      admin = await createAdminHeaders(container)
      const me = (await api.get("/admin/access-control/me", { headers: admin })).data
      await seedAccessRolesWorkflow(container).run({ input: { user_ids: [me.access.user_id] } })
      fixture = await createCheckoutFixture(container)
      taxRegionId = (
        await api.post("/admin/tax-regions", { country_code: "us", provider_id: PROVIDER }, { headers: admin })
      ).data.tax_region.id
    })

    describe("routes", () => {
      it("creates, reads, updates and deletes a rule of each method", async () => {
        const percentage = await createRule({ name: "State", code: "ST", method: "percentage", rate: 6.25 })
        expect(percentage).toMatchObject({ method: "percentage", rate: 6.25, amount: null, currency_code: null })

        const flat = await createRule({ name: "Bag fee", code: "BAG", method: "flat", amount: 0.1, currency_code: "USD" })
        expect(flat).toMatchObject({ amount: 0.1, currency_code: "usd", rate: null })

        const perUnit = await createRule({ name: "Excise", code: "EX", method: "per_unit", amount: 0.5, currency_code: "usd" })
        const volume = await createRule({
          name: "Volume",
          code: "VOL",
          method: "volume",
          currency_code: "usd",
          volume_tiers: [
            { min_quantity: 10, amount: 0.4 },
            { min_quantity: 1, amount: 0.5 },
          ],
        })
        expect(volume.volume_tiers).toEqual([
          { min_quantity: 1, amount: 0.5 },
          { min_quantity: 10, amount: 0.4 },
        ])

        const listed = (await api.get(`/admin/tax-rules?tax_region_id=${taxRegionId}`, { headers: admin })).data
        expect(listed.count).toBe(4)

        const updated = (
          await api.post(
            `/admin/tax-rules/${perUnit.id}`,
            { name: "Excise", code: "EX", method: "percentage", rate: 2 },
            { headers: admin }
          )
        ).data.tax_rule
        expect(updated).toMatchObject({ method: "percentage", rate: 2, amount: null, currency_code: null })
        expect((await api.get(`/admin/tax-rules/${perUnit.id}`, { headers: admin })).data.tax_rule.rate).toBe(2)

        const deleted = (await api.delete(`/admin/tax-rules/${flat.id}`, { headers: admin })).data
        expect(deleted).toEqual({ id: flat.id, object: "tax_rule", deleted: true })
        expect((await fail(api.get(`/admin/tax-rules/${flat.id}`, { headers: admin }))).status).toBe(404)
        expect(percentage.id).toBeDefined()
      })

      it.each([
        [{ method: "percentage" }, "rate"],
        [{ method: "percentage", rate: 150 }, "rate"],
        [{ method: "percentage", rate: 5, amount: 1 }, "amount"],
        [{ method: "flat", amount: 1 }, "currency_code"],
        [{ method: "per_unit", amount: -1, currency_code: "usd" }, "amount"],
        [{ method: "volume", currency_code: "usd", volume_tiers: [] }, "volume_tiers"],
        [
          {
            method: "volume",
            currency_code: "usd",
            volume_tiers: [
              { min_quantity: 1, amount: 1 },
              { min_quantity: 1, amount: 2 },
            ],
          },
          "volume_tiers",
        ],
        [{ method: "flat", amount: 1, currency_code: "dollars" }, "currency_code"],
        [{ method: "percentage", rate: 5, applies_to: { brand_ids: ["x"] } }, "brand_ids"],
      ])("refuses %j", async (fields, field) => {
        const refused = await fail(
          api.post("/admin/tax-rules", { tax_region_id: taxRegionId, name: "Tax", code: "T", ...fields }, { headers: admin })
        )
        expect(refused.status).toBe(400)
        expect(refused.data.message).toContain(field)
      })

      it("refuses a tax region that doesn't exist, and unknown rules", async () => {
        const region = await fail(
          api.post(
            "/admin/tax-rules",
            { tax_region_id: "txreg_missing", name: "Tax", code: "T", method: "percentage", rate: 5 },
            { headers: admin }
          )
        )
        expect(region.status).toBe(404)
        expect((await fail(api.delete("/admin/tax-rules/taxrule_missing", { headers: admin }))).status).toBe(404)
        const update = await fail(
          api.post(
            "/admin/tax-rules/taxrule_missing",
            { name: "Tax", code: "T", method: "percentage", rate: 5 },
            { headers: admin }
          )
        )
        expect(update.status).toBe(404)
      })

      it("answers 403 to staff without the tax rules permission", async () => {
        const viewer = await createAdminHeaders(getContainer())
        const refused = await fail(
          api.post(
            "/admin/tax-rules",
            { tax_region_id: taxRegionId, name: "Tax", code: "T", method: "percentage", rate: 5 },
            { headers: viewer }
          )
        )
        expect(refused.status).toBe(403)
        expect(refused.data.message).toContain("tax_rules:edit")
      })

      it("keeps tax rules apart from the regions area, and deleting needs the delete level", async () => {
        const rule = await createRule({ name: "State", code: "ST", method: "percentage", rate: 5 })
        const staffWith = async (permissions: string[]) => {
          const headers = await createAdminHeaders(getContainer())
          const me = (await api.get("/admin/access-control/me", { headers })).data
          const role = (
            await api.post(
              "/admin/access-control/roles",
              { name: `Role ${permissions.join(" ")} ${Date.now()}`, permissions },
              { headers: admin }
            )
          ).data.access_role
          await api.post(`/admin/access-control/users/${me.access.user_id}/roles`, { role_ids: [role.id] }, { headers: admin })
          return headers
        }

        const regions = await staffWith(["settings_regions:view", "settings_regions:edit", "settings_regions:delete"])
        const regionsWrite = await fail(
          api.post(
            `/admin/tax-rules/${rule.id}`,
            { name: "State", code: "ST", method: "percentage", rate: 6 },
            { headers: regions }
          )
        )
        expect(regionsWrite.status).toBe(403)

        const editor = await staffWith(["tax_rules:view", "tax_rules:edit"])
        await api.post(`/admin/tax-rules/${rule.id}`, { name: "State", code: "ST", method: "percentage", rate: 6 }, { headers: editor })
        const remove = await fail(api.delete(`/admin/tax-rules/${rule.id}`, { headers: editor }))
        expect(remove.status).toBe(403)
        expect(remove.data.message).toContain("tax_rules:delete")
      })
    })

    describe("provider", () => {
      it("puts every matching rule on a cart line as its own tax line", async () => {
        await createRule({ name: "State", code: "ST", method: "percentage", rate: 5 })
        await createRule({ name: "Bag fee", code: "BAG", method: "flat", amount: 2, currency_code: "usd", priority: 1 })
        await createRule({ name: "Excise", code: "EX", method: "per_unit", amount: 0.5, currency_code: "usd", priority: 2 })
        await createRule({ name: "Other currency", code: "EUR", method: "flat", amount: 9, currency_code: "eur" })

        const cart = await cartWith(3)
        const [item] = cart.items
        expect(item.tax_lines.map((line) => line.description)).toEqual(["State", "Bag fee", "Excise"])
        expect(item.tax_lines.every((line) => line.provider_id === "rules")).toBe(true)
        expect(Number(cart.tax_total.toFixed(2))).toBe(5)
      })

      it("only applies a rule to the product types it targets", async () => {
        await createRule({
          name: "Wine duty",
          code: "WINE",
          method: "percentage",
          rate: 10,
          applies_to: { product_type_ids: ["ptyp_not_this_one"] },
        })
        await createRule({ name: "State", code: "ST", method: "percentage", rate: 5 })

        const cart = await cartWith(1)
        expect(cart.items[0].tax_lines.map((line) => line.description)).toEqual(["State"])
        expect(Number(cart.tax_total.toFixed(2))).toBe(0.5)
      })

      it("stops applying the rules when the region switches to another provider", async () => {
        await createRule({ name: "State", code: "ST", method: "percentage", rate: 5 })
        const cart = await cartWith(1)
        expect(cart.items[0].tax_lines).toHaveLength(1)

        const switched = (
          await api.post(`/admin/tax-regions/${taxRegionId}`, { provider_id: "tp_system" }, { headers: admin })
        ).data.tax_region
        expect(switched.provider_id).toBe("tp_system")
        const fresh = await cartWith(1)
        expect(fresh.items[0].tax_lines).toEqual([])
        expect(fresh.tax_total).toBe(0)
      })

      it("taxes a draft order with no special code", async () => {
        await createRule({ name: "Excise", code: "EX", method: "per_unit", amount: 0.25, currency_code: "usd" })
        const draft = (
          await api.post(
            "/admin/draft-orders",
            {
              region_id: fixture.regionId,
              email: "buyer@example.test",
              sales_channel_id: fixture.salesChannelId,
              items: [{ variant_id: fixture.variantId, quantity: 4 }],
              shipping_address: { country_code: "us", first_name: "Ann", address_1: "1 Main St", city: "Austin" },
            },
            { headers: admin }
          )
        ).data.draft_order
        const [item] = draft.items as CartItem[]
        expect(item.tax_lines.map((line) => line.code)).toEqual(["EX"])
        // 0.25 a unit on 4 units of 10: 1 of 40, 2.5%.
        expect(item.tax_lines[0].rate).toBeCloseTo(2.5, 5)
      })
    })
  },
})
