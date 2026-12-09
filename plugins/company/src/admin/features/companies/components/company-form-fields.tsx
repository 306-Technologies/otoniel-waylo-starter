import { Input, Select } from "@medusajs/ui"
import { Controller, useFormContext } from "react-hook-form"
import { useStoreCurrencies } from "../queries"
import type { CompanyFormValues } from "../schemas/company-form.schema"
import { Field } from "@waylo-commerce/admin-ui"

// Shared by the create modal and the edit drawer.
export const CompanyFormFields = () => {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<CompanyFormValues>()
  const { data: currencies = [] } = useStoreCurrencies()

  return (
    <div className="flex flex-col gap-y-4">
      <Field label="Name" htmlFor="name" error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </Field>
      <Field label="Email" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" {...register("email")} />
      </Field>
      <Field label="Phone" htmlFor="phone" optional>
        <Input id="phone" {...register("phone")} />
      </Field>
      <Field label="Tax ID" htmlFor="tax_id" optional>
        <Input id="tax_id" {...register("tax_id")} />
      </Field>
      <Field
        label="Currency"
        htmlFor="currency_code"
        error={errors.currency_code?.message}
      >
        <Controller
          control={control}
          name="currency_code"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <Select.Trigger id="currency_code">
                <Select.Value placeholder="Choose a currency" />
              </Select.Trigger>
              <Select.Content>
                {currencies.map((currency) => (
                  <Select.Item
                    key={currency.currency_code}
                    value={currency.currency_code}
                  >
                    {currency.currency_code.toUpperCase()}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select>
          )}
        />
      </Field>
    </div>
  )
}
