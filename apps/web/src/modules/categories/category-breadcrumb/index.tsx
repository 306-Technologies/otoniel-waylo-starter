import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { HttpTypes } from "@medusajs/types"
import type { JSX } from "react"

const CategoryBreadcrumbItem = ({
  title,
  handle,
}: {
  title: string
  handle?: string
}) => {
  return (
    <li className="text-neutral-500" key={handle}>
      <LocalizedClientLink
        className="hover:text-neutral-900"
        href={handle ? `/categories/${handle}` : "/store"}
      >
        {title}
      </LocalizedClientLink>
    </li>
  )
}

/** The current page: a separator, then its name, not linked. */
export const BreadcrumbCurrent = ({ title }: { title: string }) => (
  <>
    <li className="text-neutral-500" aria-hidden>
      {">"}
    </li>
    <li className="truncate text-foreground" aria-current="page">
      {title}
    </li>
  </>
)

const CategoryBreadcrumb = ({
  categories,
  category,
  current,
}: {
  categories: HttpTypes.StoreProductCategory[]
  category: HttpTypes.StoreProductCategory
  /** The page below the category (a product), shown last and not linked. */
  current?: string
}) => {
  const generateBreadcrumbs = (
    category: HttpTypes.StoreProductCategory
  ): JSX.Element[] => {
    let currentCategory: HttpTypes.StoreProductCategory | null = category
    const breadcrumbs: JSX.Element[] = []

    breadcrumbs.unshift(
      <CategoryBreadcrumbItem
        title={currentCategory.name}
        handle={currentCategory.handle}
        key={currentCategory.id}
      />
    )

    currentCategory =
      categories.find((c) => c.id === currentCategory?.parent_category_id) ||
      null

    while (currentCategory) {
      breadcrumbs.unshift(
        <li
          className="text-neutral-500"
          key={`separator-parent-${currentCategory.id}`}
        >
          {">"}
        </li>
      )

      breadcrumbs.unshift(
        <CategoryBreadcrumbItem
          title={currentCategory.name}
          handle={currentCategory.handle}
          key={currentCategory.id}
        />
      )

      currentCategory =
        categories.find((c) => c.id === currentCategory?.parent_category_id) ||
        null
    }

    breadcrumbs.unshift(
      <li className="text-neutral-500" key={`separator-parent-base`}>
        {">"}
      </li>
    )

    breadcrumbs.unshift(
      <CategoryBreadcrumbItem title="Products" key={`base`} />
    )

    return breadcrumbs
  }

  const breadcrumbs = generateBreadcrumbs(category)

  return (
    <ul className="flex items-center gap-x-3 text-sm">
      {breadcrumbs}
      {current && <BreadcrumbCurrent title={current} />}
    </ul>
  )
}

export default CategoryBreadcrumb
