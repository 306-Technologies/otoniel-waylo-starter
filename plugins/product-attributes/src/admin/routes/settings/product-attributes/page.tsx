import { defineRouteConfig } from "@medusajs/admin-sdk"
import { LayoutComposer } from "@medusajs/dashboard/components"
import { ListBullet } from "@medusajs/icons"
import { Outlet } from "react-router-dom"
import { AttributesSection } from "../../../features/product-attributes/components/attributes-section"

// Widgets can be added to this page in the `product_attribute.list` zone.
const ProductAttributesPage = () => (
  <>
    <LayoutComposer
      widgetsZonePrefix="product_attribute.list"
      preferredLayoutId="core:single-column"
      sections={{
        main: (
          <LayoutComposer.Entry id="ProductAttributesTable">
            <AttributesSection />
          </LayoutComposer.Entry>
        ),
      }}
    />
    <Outlet />
  </>
)

export const config = defineRouteConfig({
  label: "Product Attributes",
  icon: ListBullet,
})

export const handle = {
  breadcrumb: () => "Product Attributes",
}

export default ProductAttributesPage
