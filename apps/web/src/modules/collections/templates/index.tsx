import CollectionBreadcrumb from "@/modules/collections/collection-breadcrumb"
import RefinementList from "@/modules/store/components/refinement-list"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import PaginatedProducts, {
  PaginatedProductsData,
} from "@/modules/store/templates/paginated-products"
import { HttpTypes } from "@medusajs/types"

export default function CollectionTemplate({
  sortBy,
  collection,
  page,
  products,
}: {
  sortBy?: SortOptions
  collection: HttpTypes.StoreCollection
  page?: string
  products: PaginatedProductsData | null
}) {
  const pageNumber = page ? parseInt(page) : 1
  const sort = sortBy || "created_at"

  return (
    <div className="bg-neutral-100">
      <div className="flex flex-col py-6 content-container gap-4">
        <CollectionBreadcrumb collection={collection} />
        <div className="flex flex-col small:flex-row small:items-start gap-3">
          <RefinementList
            sortBy={sort}
            listName={collection.title}
            hideOptionsPicker
          />
          <div className="w-full">
            <PaginatedProducts page={pageNumber} data={products} />
          </div>
        </div>
      </div>
    </div>
  )
}
