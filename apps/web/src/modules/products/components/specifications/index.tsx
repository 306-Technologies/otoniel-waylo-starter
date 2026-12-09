import { specificationText } from "@/lib/util/product-attributes"
import type { ProductSpecification } from "@/types/product-attribute"

/** The product's visible attributes as label and value rows, in the merchant's order. */
export default function Specifications({
  specifications,
}: {
  specifications: ProductSpecification[]
}) {
  if (!specifications.length) {
    return null
  }

  return (
    <section
      aria-labelledby="product-specifications"
      className="flex flex-col gap-y-4 rounded-3xl bg-card p-5 text-card-foreground small:p-8"
      data-testid="product-specifications"
    >
      <h2 id="product-specifications" className="heading-subsection">
        Specifications
      </h2>
      <dl className="grid grid-cols-1 small:grid-cols-2 small:gap-x-8">
        {specifications.map((specification) => (
          <div
            key={specification.handle}
            className="flex items-baseline justify-between gap-4 border-t border-border py-3"
          >
            <dt className="label-mono text-muted-foreground">
              {specification.label}
            </dt>
            <dd className="text-right text-sm text-foreground">
              {specificationText(specification)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
