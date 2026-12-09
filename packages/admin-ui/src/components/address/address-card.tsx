import { Badge, Text } from "@medusajs/ui"
import { type AddressLike, formatAddressLines } from "@waylo-commerce/utils"
import type { ReactNode } from "react"

export type AddressCardProps = {
  address: AddressLike
  /** Grey badge, for example "Billing" or "Shipping". */
  label?: string
  /** Adds a green "Default" badge. */
  isDefault?: boolean
  /** Usually an `ActionMenu` with Edit and Delete. */
  actions?: ReactNode
}

/** One address as a card. Use it everywhere the admin shows a full address. */
export const AddressCard = ({
  address,
  label,
  isDefault,
  actions,
}: AddressCardProps) => (
  <div className="flex items-start justify-between rounded-lg bg-ui-bg-component px-4 py-3 shadow-elevation-card-rest">
    <div className="flex flex-col gap-y-6">
      {(label || isDefault) && (
        <div className="flex items-center gap-x-2">
          {label && <Badge size="2xsmall">{label}</Badge>}
          {isDefault && (
            <Badge size="2xsmall" color="green">
              Default
            </Badge>
          )}
        </div>
      )}
      <div>
        {formatAddressLines(address).map((line) => (
          <Text key={line} size="small" className="text-ui-fg-subtle">
            {line}
          </Text>
        ))}
      </div>
    </div>
    {actions}
  </div>
)

/** Stacks `AddressCard`s inside a section `Container`. */
export const AddressCardList = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-y-2 p-2">{children}</div>
)
