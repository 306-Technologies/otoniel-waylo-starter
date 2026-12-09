import type { BigNumberInput, ITaxProvider, RemoteQueryFunction, TaxTypes } from "@medusajs/framework/types"
import { MathBN, MedusaError } from "@medusajs/framework/utils"
import { calculateRuleTaxLines, needsNetContent, needsProductTargets } from "../../tax/calculate"
import { loadNetContent, loadProductTargets, loadRulesForAddress } from "../../tax/load-rules"
import type { NetContent, ProductTargets, TaxableLine } from "../../tax/types"

type Cradle = { query?: RemoteQueryFunction }

const toNumber = (value: BigNumberInput | undefined): number =>
  value === undefined || value === null ? 0 : MathBN.convert(value).toNumber()

// Medusa's own rates for the region, as the system provider returns them, so a
// region keeps its default rate when it switches to this provider.
function nativeLines(
  providerId: string,
  itemLines: TaxTypes.ItemTaxCalculationLine[],
  shippingLines: TaxTypes.ShippingTaxCalculationLine[]
): (TaxTypes.ItemTaxLineDTO | TaxTypes.ShippingTaxLineDTO)[] {
  return [
    ...itemLines.flatMap((line) =>
      line.rates.map((rate) => ({
        rate_id: rate.id,
        rate: rate.rate ?? 0,
        name: rate.name,
        code: rate.code,
        line_item_id: line.line_item.id,
        provider_id: providerId,
      }))
    ),
    ...shippingLines.flatMap((line) =>
      line.rates.map((rate) => ({
        rate_id: rate.id,
        rate: rate.rate ?? 0,
        name: rate.name,
        code: rate.code,
        shipping_line_id: line.shipping_line.id,
        provider_id: providerId,
      }))
    ),
  ]
}

// Picked per tax region in the admin. Every tax rule of the region that
// applies to a line item becomes its own tax line; rules never touch shipping.
class RulesTaxProvider implements ITaxProvider {
  static identifier = "rules"

  constructor(private readonly cradle_: Cradle) {}

  getIdentifier(): string {
    return RulesTaxProvider.identifier
  }

  private query(): RemoteQueryFunction {
    try {
      const query = this.cradle_.query
      if (query) {
        return query
      }
    } catch {
      // The container throws on a name that isn't registered.
    }
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      'The tax rules provider needs the tax module registered with dependencies: ["query"]. withWayloCommerce does this.'
    )
  }

  async getTaxLines(
    itemLines: TaxTypes.ItemTaxCalculationLine[],
    shippingLines: TaxTypes.ShippingTaxCalculationLine[],
    context: TaxTypes.TaxCalculationContext
  ): Promise<(TaxTypes.ItemTaxLineDTO | TaxTypes.ShippingTaxLineDTO)[]> {
    const providerId = this.getIdentifier()
    const native = nativeLines(providerId, itemLines, shippingLines)
    if (!itemLines.length) {
      return native
    }

    const query = this.query()
    const rules = await loadRulesForAddress(query, context.address)
    if (!rules.length) {
      return native
    }

    const items: TaxableLine[] = itemLines.map(({ line_item: item }) => ({
      id: item.id,
      product_id: item.product_id,
      product_type_id: item.product_type_id ?? null,
      quantity: toNumber(item.quantity),
      unit_price: toNumber(item.unit_price),
      currency_code: item.currency_code ?? null,
    }))
    const [products, contents] = await Promise.all([
      needsProductTargets(rules)
        ? loadProductTargets(query, [...new Set(items.map((line) => line.product_id))])
        : new Map<string, ProductTargets>(),
      needsNetContent(rules) ? loadNetContent(query, items.map((line) => line.id)) : new Map<string, NetContent>(),
    ])
    const lines = items.map((line) => ({ ...line, net_content: contents.get(line.id) ?? null }))

    const ruleLines = calculateRuleTaxLines(lines, rules, products).map((line) => ({
      rate: line.rate,
      name: line.name,
      code: line.code,
      line_item_id: line.line_item_id,
      provider_id: providerId,
    }))
    return [...native, ...ruleLines]
  }
}

export default RulesTaxProvider
