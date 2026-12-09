import type { HttpTypes } from "@medusajs/types"
import type { LucideIcon } from "lucide-react"

const countryName = (code: string) => {
  try {
    return (
      new Intl.DisplayNames(["en"], { type: "region" }).of(
        code.toUpperCase()
      ) ?? code
    )
  } catch {
    return code.toUpperCase()
  }
}

/** A delivery or billing address (Figma "Card/Delivery address"). */
const AddressCard = ({
  title,
  Icon,
  address,
  testId,
}: {
  title: string
  Icon: LucideIcon
  address: HttpTypes.StoreOrderAddress
  testId: string
}) => {
  const name = [address.first_name, address.last_name].filter(Boolean).join(" ")
  const lines = [
    name,
    [address.address_1, address.address_2].filter(Boolean).join(", "),
    [address.postal_code, address.city, address.province]
      .filter(Boolean)
      .join(" ") +
      (address.country_code ? `, ${countryName(address.country_code)}` : ""),
    address.phone,
  ].filter(Boolean)

  return (
    <section
      className="flex flex-col gap-2.5 rounded-3xl bg-card p-5 text-card-foreground"
      data-testid={testId}
    >
      <h2 className="flex items-center justify-between gap-2 text-lg font-semibold">
        {title}
        <Icon aria-hidden size={16} className="text-muted-foreground" />
      </h2>
      {address.company && <p className="font-medium">{address.company}</p>}
      <address className="text-sm not-italic leading-relaxed text-muted-foreground">
        {lines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </address>
    </section>
  )
}

export default AddressCard
