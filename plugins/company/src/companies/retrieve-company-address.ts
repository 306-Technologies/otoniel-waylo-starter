import { MedusaError } from "@medusajs/framework/utils"
import type CompanyModuleService from "../modules/company/service"

// An address of this company, or not found. An address of another company is
// also not found, so callers can't probe other companies' address ids.
export async function retrieveCompanyAddress(
  companies: CompanyModuleService,
  companyId: string,
  addressId: string
) {
  const [address] = await companies.listCompanyAddresses({
    id: addressId,
    company_id: companyId,
  })

  if (!address) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Company address with id ${addressId} was not found`
    )
  }

  return address
}

// Clears the default flag on the company's other defaults of this type and
// returns their ids, so a compensation can set them back. Must run before an
// address becomes the default: the database allows one default per type.
export async function clearOtherDefaults(
  companies: CompanyModuleService,
  companyId: string,
  type: "billing" | "shipping",
  exceptId?: string
): Promise<string[]> {
  const defaults = await companies.listCompanyAddresses(
    { company_id: companyId, type, is_default: true },
    { select: ["id"] }
  )
  const ids = defaults.map(({ id }) => id).filter((id) => id !== exceptId)

  if (ids.length) {
    await companies.updateCompanyAddresses(
      ids.map((id) => ({ id, is_default: false }))
    )
  }

  return ids
}

export async function restoreDefaults(
  companies: CompanyModuleService,
  ids: string[]
) {
  if (ids.length) {
    await companies.updateCompanyAddresses(
      ids.map((id) => ({ id, is_default: true }))
    )
  }
}
