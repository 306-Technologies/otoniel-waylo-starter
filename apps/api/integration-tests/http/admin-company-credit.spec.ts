import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import type { IEventBusModuleService } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

type ErrorResponse = { status: number; data: { message: string } }
type EmittedEvent = { name: string; data: unknown }

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let companyId: string
    let emitted: EmittedEvent[]

    beforeEach(async () => {
      const container = getContainer()
      headers = await createAdminHeaders(container)
      const response = await api.post(
        "/admin/companies",
        { name: "Northwind Supply", email: "buying@northwind.example" },
        { headers },
      )
      companyId = response.data.company.id
      emitted = []
      const eventBus = container.resolve<IEventBusModuleService>(
        Modules.EVENT_BUS,
      )
      jest.spyOn(eventBus, "emit").mockImplementation(async (events) => {
        const list = Array.isArray(events) ? events : [events]
        emitted.push(...list.map(({ name, data }) => ({ name, data })))
      })
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const credit = async () =>
      (await api.get(`/admin/companies/${companyId}/credit`, { headers })).data
        .company_credit

    const setCredit = (body: Record<string, unknown>) =>
      api.post(`/admin/companies/${companyId}/credit`, body, { headers })

    it("returns null for a company without net terms", async () => {
      expect(await credit()).toBeNull()
    })

    it("sets net terms without a limit, as before limits existed", async () => {
      const created = await setCredit({ status: "active", terms_days: 45 })

      expect(created.data.company_credit).toMatchObject({
        company_id: companyId,
        status: "active",
        terms_days: 45,
        credit_limit: null,
      })
    })

    it("sets a limit in the company's currency and keeps it when omitted", async () => {
      const company = (await api.get(`/admin/companies/${companyId}`, { headers }))
        .data.company
      const store = (
        await api.get(
          "/admin/stores?fields=id,supported_currencies.currency_code,supported_currencies.is_default",
          { headers },
        )
      ).data.stores[0]
      const supported: { currency_code: string; is_default: boolean }[] =
        store.supported_currencies
      const other = company.currency_code === "usd" ? "eur" : "usd"

      if (!supported.some((currency) => currency.currency_code === other)) {
        await api.post(
          `/admin/stores/${store.id}`,
          {
            supported_currencies: [
              ...supported.map(({ currency_code, is_default }) => ({
                currency_code,
                is_default,
              })),
              { currency_code: other, is_default: false },
            ],
          },
          { headers },
        )
      }

      const created = await setCredit({
        status: "active",
        terms_days: 30,
        credit_limit: 25000,
      })

      expect(created.data.company_credit).toMatchObject({
        credit_limit: 25000,
        currency_code: company.currency_code,
      })

      const kept = await setCredit({ status: "on_hold", terms_days: 60 })

      expect(kept.data.company_credit).toMatchObject({
        id: created.data.company_credit.id,
        status: "on_hold",
        terms_days: 60,
        credit_limit: 25000,
        currency_code: company.currency_code,
      })

      const currencyOnly = await fail(
        setCredit({ status: "active", terms_days: 14, currency_code: other }),
      )

      expect(currencyOnly.status).toBe(400)

      const changed = await setCredit({
        status: "active",
        terms_days: 14,
        credit_limit: 10000.5,
        currency_code: other.toUpperCase(),
      })

      expect(changed.data.company_credit).toMatchObject({
        credit_limit: 10000.5,
        currency_code: other,
      })

      const cleared = await setCredit({
        status: "active",
        terms_days: 14,
        credit_limit: null,
      })

      expect(cleared.data.company_credit.credit_limit).toBeNull()
      expect(await credit()).toMatchObject({ credit_limit: null, terms_days: 14 })
    })

    it("emits company.updated and company-credit.updated on set and remove", async () => {
      const created = await setCredit({
        status: "active",
        terms_days: 30,
        credit_limit: 5000,
      })
      await api.delete(`/admin/companies/${companyId}/credit`, { headers })

      const creditEvents = emitted.filter(
        (event) => event.name === "company-credit.updated",
      )
      const companyEvents = emitted.filter((event) => event.name === "company.updated")

      expect(creditEvents).toHaveLength(2)
      expect(creditEvents[0].data).toEqual({
        id: created.data.company_credit.id,
        company_id: companyId,
      })
      expect(companyEvents).toHaveLength(2)
      expect(companyEvents[0].data).toEqual({ id: companyId })
    })

    it("removes net terms and can set them again", async () => {
      await setCredit({ status: "active", terms_days: 30, credit_limit: 1000 })

      const deleted = await api.delete(`/admin/companies/${companyId}/credit`, {
        headers,
      })

      expect(deleted.data).toMatchObject({ object: "company_credit", deleted: true })
      expect(await credit()).toBeNull()

      const again = await setCredit({ status: "active", terms_days: 14 })

      expect(again.data.company_credit).toMatchObject({
        terms_days: 14,
        credit_limit: null,
      })
    })

    it("returns 404 for an unknown company or missing net terms", async () => {
      const get = await fail(api.get("/admin/companies/comp_missing/credit", { headers }))
      const set = await fail(
        api.post(
          "/admin/companies/comp_missing/credit",
          { status: "active", terms_days: 30 },
          { headers },
        ),
      )
      const remove = await fail(
        api.delete("/admin/companies/comp_missing/credit", { headers }),
      )
      const noTerms = await fail(
        api.delete(`/admin/companies/${companyId}/credit`, { headers }),
      )

      expect([get.status, set.status, remove.status, noTerms.status]).toEqual([
        404, 404, 404, 404,
      ])
      expect(remove.data.message).toContain("Company with id")
    })

    it("refuses unauthenticated calls and bad bodies", async () => {
      const anonymous = await fail(api.get(`/admin/companies/${companyId}/credit`))
      const bodies = [
        { status: "open", terms_days: 30 },
        { status: "active", terms_days: 7.5 },
        { status: "active", terms_days: 400 },
        { status: "active", terms_days: 30, credit_limit: -1 },
        { status: "active", credit_limit: 1000 },
        { status: "active", terms_days: 30, company_id: "comp_x" },
        { status: "active", terms_days: 30, credit_limit: 1000, currency_code: "xyz" },
      ]
      const responses = await Promise.all(bodies.map((body) => fail(setCredit(body))))

      expect(anonymous.status).toBe(401)
      expect(responses.map((response) => response.status)).toEqual(
        bodies.map(() => 400),
      )
      expect(await credit()).toBeNull()
    })

    it("returns 404 for the net terms of a deleted company", async () => {
      await setCredit({ status: "active", terms_days: 30, credit_limit: 1000 })
      await api.delete(`/admin/companies/${companyId}`, { headers })

      const get = await fail(
        api.get(`/admin/companies/${companyId}/credit`, { headers }),
      )
      const set = await fail(setCredit({ status: "active", terms_days: 30 }))

      expect([get.status, set.status]).toEqual([404, 404])
    })
  },
})
