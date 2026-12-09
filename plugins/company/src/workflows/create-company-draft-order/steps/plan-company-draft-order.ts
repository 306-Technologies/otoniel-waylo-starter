import type {
  CreateOrderAddressDTO,
  ICustomerModuleService,
  IRegionModuleService,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  companyNotActiveError,
  customerEmailRequiredError,
  notAnEmployeeError,
  notSalesRepError,
} from "../../../errors"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { AdminCreateCompanyDraftOrder } from "../../../schemas/draft-orders"

export type CreateCompanyDraftOrderInput = AdminCreateCompanyDraftOrder & {
  company_id: string
  sales_rep_id: string
}

type AddressRow = {
  first_name: string | null
  last_name: string | null
  company: string | null
  address_1: string | null
  address_2: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  country_code: string | null
  phone: string | null
}

function toOrderAddress(address: AddressRow | undefined): CreateOrderAddressDTO | undefined {
  if (!address) {
    return undefined
  }

  return {
    first_name: address.first_name ?? undefined,
    last_name: address.last_name ?? undefined,
    company: address.company ?? undefined,
    address_1: address.address_1 ?? undefined,
    address_2: address.address_2 ?? undefined,
    city: address.city ?? undefined,
    province: address.province ?? undefined,
    postal_code: address.postal_code ?? undefined,
    country_code: address.country_code ?? undefined,
    phone: address.phone ?? undefined,
  }
}

// The rep must be assigned to the company, checked here rather than in the
// route so every caller of the workflow gets it. Read-only, so no compensation.
export const planCompanyDraftOrderStep = createStep(
  "plan-company-draft-order",
  async (input: CreateCompanyDraftOrderInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const customers = container.resolve<ICustomerModuleService>(Modules.CUSTOMER)
    const regions = container.resolve<IRegionModuleService>(Modules.REGION)
    const company = await companies.retrieveCompany(input.company_id, {
      select: ["id", "status"],
    })
    const [assignment] = await companies.listSalesRepAssignments(
      { company_id: company.id, user_id: input.sales_rep_id },
      { select: ["id"], take: 1 }
    )

    if (!assignment) {
      throw notSalesRepError()
    }

    if (company.status !== "active") {
      throw companyNotActiveError()
    }

    const [employee] = await companies.listEmployees(
      { company_id: company.id, customer_id: input.customer_id, status: ["active"] },
      { select: ["id"], take: 1 }
    )

    if (!employee) {
      throw notAnEmployeeError()
    }

    const customer = await customers.retrieveCustomer(input.customer_id, {
      select: ["id", "email"],
    })
    if (!customer.email) {
      throw customerEmailRequiredError()
    }

    const region = await regions.retrieveRegion(input.region_id, {
      select: ["id", "currency_code"],
    })
    const defaults = await companies.listCompanyAddresses(
      { company_id: company.id, is_default: true },
      { take: 2 }
    )

    return new StepResponse({
      customer_id: customer.id,
      email: customer.email,
      region_id: region.id,
      currency_code: region.currency_code,
      sales_channel_id: input.sales_channel_id,
      billing_address: toOrderAddress(
        defaults.find((address) => address.type === "billing")
      ),
      shipping_address: toOrderAddress(
        defaults.find((address) => address.type === "shipping")
      ),
    })
  }
)
