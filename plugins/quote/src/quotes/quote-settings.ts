import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import type { CompanySettingsOverride } from "@waylo-commerce/types"
import { quoteRuleError } from "../errors"

export async function assertQuotesEnabled(container: MedusaContainer) {
  const settings = await getB2BSettings(container)

  if (!settings["quote.enabled"]) {
    throw quoteRuleError("quotes_disabled")
  }
}

// `quote.validity_days`, with the company's override when it sets one.
export async function getQuoteValidityDays(
  container: MedusaContainer,
  companyId: string
): Promise<number> {
  const settings = await getB2BSettings(container)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "company",
    fields: ["id", "settings_override"],
    filters: { id: companyId },
  })
  const companies: { settings_override: CompanySettingsOverride | null }[] =
    data

  return (
    companies[0]?.settings_override?.["quote.validity_days"] ??
    settings["quote.validity_days"]
  )
}

export function quoteExpiry(from: Date, validityDays: number): Date {
  return new Date(from.getTime() + validityDays * 24 * 60 * 60 * 1000)
}
