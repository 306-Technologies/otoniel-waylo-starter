import { Button } from "@waylo-commerce/ui/components/button"
import { Input } from "@waylo-commerce/ui/components/input"
import { Label } from "@waylo-commerce/ui/components/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@waylo-commerce/ui/components/select"
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@waylo-commerce/ui/components/sheet"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { SubmitButton } from "@/modules/checkout/components/submit-button"
import type { HttpTypes } from "@medusajs/types"
import { useId, type ReactNode } from "react"

type AddressDefaults = Partial<
  Pick<
    HttpTypes.StoreCustomerAddress,
    | "first_name"
    | "last_name"
    | "company"
    | "address_1"
    | "address_2"
    | "postal_code"
    | "city"
    | "province"
    | "country_code"
    | "phone"
  >
>

const Field = ({
  id,
  label,
  optional,
  className,
  children,
}: {
  id: string
  label: string
  optional?: boolean
  className?: string
  children: ReactNode
}) => (
  <div className={cn("flex flex-col gap-1.5", className)}>
    <Label htmlFor={id} size="small" weight="plus">
      {label}
      {optional && (
        <span className="font-normal text-muted-foreground"> (optional)</span>
      )}
    </Label>
    {children}
  </div>
)

/**
 * The address form in a side sheet, shared by "Add address" and "Edit address" in checkout and the
 * account's Addresses tab. The caller owns the form action and open state.
 */
const AddressFormSheet = ({
  open,
  onOpenChange,
  title,
  description,
  region,
  address,
  action,
  error,
  testId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  region: HttpTypes.StoreRegion
  address?: AddressDefaults
  action: (data: FormData) => void
  error?: string | null
  testId?: string
}) => {
  const id = useId()
  const field = (name: string) => `${id}-${name}`
  const countries = region.countries ?? []
  const defaultCountry =
    address?.country_code ||
    (countries.length === 1 ? countries[0]?.iso_2 : undefined)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        {...(!description && { "aria-describedby": undefined })}
        data-testid={testId}
      >
        <form action={action} className="flex min-h-0 flex-1 flex-col">
          <SheetHeader>
            <SheetTitle className="font-display text-xl uppercase">
              {title}
            </SheetTitle>
            {description && (
              <SheetDescription className="text-ui text-muted-foreground">
                {description}
              </SheetDescription>
            )}
          </SheetHeader>

          <SheetBody className="grid content-start grid-cols-1 gap-4 overflow-y-auto xsmall:grid-cols-2">
            <Field id={field("first_name")} label="First name">
              <Input
                id={field("first_name")}
                name="first_name"
                required
                autoComplete="given-name"
                defaultValue={address?.first_name ?? undefined}
                data-testid="first-name-input"
              />
            </Field>
            <Field id={field("last_name")} label="Last name">
              <Input
                id={field("last_name")}
                name="last_name"
                required
                autoComplete="family-name"
                defaultValue={address?.last_name ?? undefined}
                data-testid="last-name-input"
              />
            </Field>
            <Field
              id={field("company")}
              label="Company"
              optional
              className="xsmall:col-span-2"
            >
              <Input
                id={field("company")}
                name="company"
                autoComplete="organization"
                defaultValue={address?.company ?? undefined}
                data-testid="company-input"
              />
            </Field>
            <Field
              id={field("address_1")}
              label="Address"
              className="xsmall:col-span-2"
            >
              <Input
                id={field("address_1")}
                name="address_1"
                required
                autoComplete="address-line1"
                defaultValue={address?.address_1 ?? undefined}
                data-testid="address-1-input"
              />
            </Field>
            <Field
              id={field("address_2")}
              label="Apartment, suite, etc."
              optional
              className="xsmall:col-span-2"
            >
              <Input
                id={field("address_2")}
                name="address_2"
                autoComplete="address-line2"
                defaultValue={address?.address_2 ?? undefined}
                data-testid="address-2-input"
              />
            </Field>
            <Field id={field("postal_code")} label="Postal code">
              <Input
                id={field("postal_code")}
                name="postal_code"
                required
                autoComplete="postal-code"
                defaultValue={address?.postal_code ?? undefined}
                data-testid="postal-code-input"
              />
            </Field>
            <Field id={field("city")} label="City">
              <Input
                id={field("city")}
                name="city"
                required
                autoComplete="address-level2"
                defaultValue={address?.city ?? undefined}
                data-testid="city-input"
              />
            </Field>
            <Field id={field("province")} label="Province / State" optional>
              <Input
                id={field("province")}
                name="province"
                autoComplete="address-level1"
                defaultValue={address?.province ?? undefined}
                data-testid="state-input"
              />
            </Field>
            <Field id={field("country_code")} label="Country">
              <Select
                name="country_code"
                required
                autoComplete="country"
                defaultValue={defaultCountry ?? undefined}
              >
                <SelectTrigger
                  id={field("country_code")}
                  data-testid="country-select"
                >
                  <SelectValue placeholder="Select a country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.iso_2} value={country.iso_2 ?? ""}>
                      {country.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field
              id={field("phone")}
              label="Phone"
              optional
              className="xsmall:col-span-2"
            >
              <Input
                id={field("phone")}
                name="phone"
                type="tel"
                autoComplete="tel"
                defaultValue={address?.phone ?? undefined}
                data-testid="phone-input"
              />
            </Field>
            {error && (
              <p
                role="alert"
                className="text-ui text-destructive xsmall:col-span-2"
                data-testid="address-error"
              >
                {error}
              </p>
            )}
          </SheetBody>

          <SheetFooter>
            <SheetClose asChild>
              <Button
                type="button"
                variant="secondary"
                size="large"
                data-testid="cancel-button"
              >
                Cancel
              </Button>
            </SheetClose>
            <SubmitButton data-testid="save-button">Save</SubmitButton>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}

export default AddressFormSheet
