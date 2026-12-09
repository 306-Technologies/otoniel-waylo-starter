import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import { PRODUCT_ATTRIBUTE_MODULE } from "../../modules/product-attribute"
import type ProductAttributeModuleService from "../../modules/product-attribute/service"

export const productAttributeService = (container: MedusaContainer) =>
  container.resolve<ProductAttributeModuleService>(PRODUCT_ATTRIBUTE_MODULE)

export async function retrieveAttributeOrThrow(container: MedusaContainer, id: string) {
  const [attribute] = await productAttributeService(container).listProductAttributes(
    { id },
    { relations: ["options"] }
  )
  if (!attribute) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product attribute with id ${id} was not found`)
  }
  return attribute
}

export async function assertOptionValueFree(
  container: MedusaContainer,
  attribute: { id: string; label: string },
  value: string,
  exceptOptionId?: string
): Promise<void> {
  const options = await productAttributeService(container).listProductAttributeOptions(
    { attribute_id: attribute.id },
    { select: ["id", "value"] }
  )
  const taken = options.some(
    (option) => option.id !== exceptOptionId && option.value.toLowerCase() === value.toLowerCase()
  )
  if (taken) {
    throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, `${attribute.label} already has an option "${value}".`)
  }
}
