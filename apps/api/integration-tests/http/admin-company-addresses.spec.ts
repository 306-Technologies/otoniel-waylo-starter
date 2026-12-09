import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { createAdminHeaders } from "../helpers/admin-headers"

jest.setTimeout(60 * 1000)

// The api doesn't import plugin implementation, so the company service is
// typed here with only what the test calls.
type CompanyService = {
  createCompanyAddresses: (...args: unknown[]) => Promise<unknown>
  updateCompanyAddresses: (data: unknown) => Promise<unknown>
}

type Address = { id: string; type: string; is_default: boolean }
type ErrorResponse = {
  status: number
  data: { code?: string; message: string }
}

medusaIntegrationTestRunner({
  env: {},
  testSuite: ({ api, getContainer }) => {
    let headers: Record<string, string>
    let companyId: string

    beforeEach(async () => {
      headers = await createAdminHeaders(getContainer())
      companyId = await createCompany("Northwind Supply")
    })

    afterEach(() => {
      jest.restoreAllMocks()
    })

    async function createCompany(name: string): Promise<string> {
      const response = await api.post(
        "/admin/companies",
        {
          name,
          email: `buying@${name.toLowerCase().replace(/\W/g, "")}.example`,
        },
        { headers },
      )
      return response.data.company.id
    }

    const fail = (request: Promise<unknown>) =>
      request.then(
        () => {
          throw new Error("expected the request to fail")
        },
        (error: { response: ErrorResponse }) => error.response,
      )

    const addAddress = async (
      body: Record<string, unknown>,
      company = companyId,
    ): Promise<Address> => {
      const response = await api.post(
        `/admin/companies/${company}/addresses`,
        { address_1: "100 Dock Road", country_code: "US", ...body },
        { headers },
      )
      return response.data.address
    }

    const listAddresses = async (query = ""): Promise<Address[]> => {
      const response = await api.get(
        `/admin/companies/${companyId}/addresses${query}`,
        { headers },
      )
      return response.data.addresses
    }

    const defaults = async () =>
      (await listAddresses())
        .filter((address) => address.is_default)
        .map((address) => `${address.type}:${address.id}`)
        .sort()

    it("returns 404 for an unknown company", async () => {
      const response = await fail(
        api.get("/admin/companies/comp_missing/addresses", { headers }),
      )

      expect(response.status).toBe(404)
    })

    it("creates an address and filters by type", async () => {
      const billing = await addAddress({ type: "billing" })
      await addAddress({ type: "shipping" })

      expect(billing).toEqual(
        expect.objectContaining({
          company_id: companyId,
          type: "billing",
          is_default: false,
          country_code: "us",
        }),
      )
      expect((await listAddresses("?type=billing")).map((a) => a.id)).toEqual([
        billing.id,
      ])
    })

    it("rejects an unknown field", async () => {
      const response = await fail(
        api.post(
          `/admin/companies/${companyId}/addresses`,
          { type: "billing", label: "HQ" },
          { headers },
        ),
      )

      expect(response.status).toBe(400)
    })

    describe("default address", () => {
      it("replaces the previous default of the same type only", async () => {
        const firstShipping = await addAddress({
          type: "shipping",
          is_default: true,
        })
        const billing = await addAddress({ type: "billing", is_default: true })
        const secondShipping = await addAddress({
          type: "shipping",
          is_default: true,
        })

        expect(await defaults()).toEqual(
          [`billing:${billing.id}`, `shipping:${secondShipping.id}`].sort(),
        )
        expect(
          (await listAddresses()).find((a) => a.id === firstShipping.id)
            ?.is_default,
        ).toBe(false)
      })

      it("moves the default when an update sets it", async () => {
        const first = await addAddress({ type: "shipping", is_default: true })
        const second = await addAddress({ type: "shipping" })

        await api.post(
          `/admin/companies/${companyId}/addresses/${second.id}`,
          { is_default: true },
          { headers },
        )

        expect(await defaults()).toEqual([`shipping:${second.id}`])
        expect(first.is_default).toBe(true)
      })

      it("takes the other type's default slot when a default changes type", async () => {
        const billing = await addAddress({ type: "billing", is_default: true })
        const shipping = await addAddress({
          type: "shipping",
          is_default: true,
        })

        await api.post(
          `/admin/companies/${companyId}/addresses/${shipping.id}`,
          { type: "billing" },
          { headers },
        )

        expect(await defaults()).toEqual([`billing:${shipping.id}`])
        expect(
          (await listAddresses()).find((a) => a.id === billing.id)?.is_default,
        ).toBe(false)
      })

      it("keeps the old default when creating the new one fails", async () => {
        const first = await addAddress({ type: "shipping", is_default: true })
        const companies = getContainer().resolve<CompanyService>("company")
        jest
          .spyOn(companies, "createCompanyAddresses")
          .mockRejectedValueOnce(new Error("insert failed"))

        await fail(addAddress({ type: "shipping", is_default: true }))

        expect(await defaults()).toEqual([`shipping:${first.id}`])
      })

      it("keeps the old default when updating to the new one fails", async () => {
        const first = await addAddress({ type: "shipping", is_default: true })
        const second = await addAddress({ type: "shipping" })
        const companies = getContainer().resolve<CompanyService>("company")
        const update = companies.updateCompanyAddresses.bind(companies)
        // Fail only the update of the address being edited, not the step
        // that clears the old default.
        jest
          .spyOn(companies, "updateCompanyAddresses")
          .mockImplementation(async (data) => {
            if (
              typeof data === "object" &&
              data !== null &&
              "id" in data &&
              data.id === second.id
            ) {
              throw new Error("update failed")
            }
            return update(data)
          })

        await fail(
          api.post(
            `/admin/companies/${companyId}/addresses/${second.id}`,
            { is_default: true },
            { headers },
          ),
        )

        expect(await defaults()).toEqual([`shipping:${first.id}`])
      })
    })

    it("hides another company's address", async () => {
      const otherCompany = await createCompany("Contoso Tools")
      const other = await addAddress({ type: "billing" }, otherCompany)

      const update = await fail(
        api.post(
          `/admin/companies/${companyId}/addresses/${other.id}`,
          { city: "Elsewhere" },
          { headers },
        ),
      )
      const remove = await fail(
        api.delete(`/admin/companies/${companyId}/addresses/${other.id}`, {
          headers,
        }),
      )

      expect(update.status).toBe(404)
      expect(remove.status).toBe(404)
    })

    it("deletes an address", async () => {
      const address = await addAddress({ type: "billing", is_default: true })

      const response = await api.delete(
        `/admin/companies/${companyId}/addresses/${address.id}`,
        { headers },
      )

      expect(response.data).toEqual({
        id: address.id,
        object: "company_address",
        deleted: true,
      })
      expect(await listAddresses()).toEqual([])
    })
  },
})
