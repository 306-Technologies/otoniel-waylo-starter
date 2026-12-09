import { MedusaService } from "@medusajs/framework/utils"
import ProductAttribute from "./models/product-attribute"
import ProductAttributeOption from "./models/product-attribute-option"
import ProductAttributeValue from "./models/product-attribute-value"

class ProductAttributeModuleService extends MedusaService({
  ProductAttribute,
  ProductAttributeOption,
  ProductAttributeValue,
}) {}

export default ProductAttributeModuleService
