import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Button, Input, Select, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import type { ReactNode } from "react"
import { Controller, useForm, type Control } from "react-hook-form"
import { useStoreCurrencies } from "../../companies/queries"
import { useSetCompanyCredit } from "../mutations"
import {
  CREDIT_STATUSES,
  CreditFormSchema,
  termsOptions,
  toCreditBody,
  type CreditFormValues,
} from "../schemas/credit-form.schema"
import type { CompanyCredit } from "../types"

const SelectField = ({
  control,
  name,
  children,
}: {
  control: Control<CreditFormValues>
  name: "status" | "currency_code" | "terms_days"
  children: ReactNode
}) => (
  <Controller
    control={control}
    name={name}
    render={({ field }) => (
      <Select value={field.value} onValueChange={field.onChange}>
        <Select.Trigger id={name}>
          <Select.Value />
        </Select.Trigger>
        <Select.Content>{children}</Select.Content>
      </Select>
    )}
  />
)

export const CreditDrawer = ({
  companyId,
  companyCurrency,
  credit,
}: {
  companyId: string
  companyCurrency: string
  credit: CompanyCredit | null
}) => {
  const { handleSuccess } = useRouteModal()
  const { mutateAsync, isPending } = useSetCompanyCredit(companyId)
  const { data: currencies = [] } = useStoreCurrencies()
  const form = useForm<CreditFormValues>({
    resolver: standardSchemaResolver(CreditFormSchema),
    defaultValues: {
      status: credit?.status ?? "active",
      terms_days: String(credit?.terms_days ?? 30),
      credit_limit:
        credit?.credit_limit === null || credit?.credit_limit === undefined
          ? ""
          : String(credit.credit_limit),
      currency_code: credit?.currency_code ?? companyCurrency,
    },
  })
  const {
    register,
    control,
    formState: { errors },
  } = form

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await mutateAsync(toCreditBody(values))
      toast.success("Net terms saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save net terms")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
      <RouteDrawer.Header>
        <RouteDrawer.Title>Net terms</RouteDrawer.Title>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="flex flex-col gap-y-4 overflow-y-auto">
        <Field label="Status" htmlFor="status" error={errors.status?.message}>
          <SelectField control={control} name="status">
            {CREDIT_STATUSES.map((status) => (
              <Select.Item key={status.value} value={status.value}>
                {status.label}
              </Select.Item>
            ))}
          </SelectField>
        </Field>
        <Field
          label="Currency"
          htmlFor="currency_code"
          error={errors.currency_code?.message}
        >
          <SelectField control={control} name="currency_code">
            {currencies.map((currency) => (
              <Select.Item
                key={currency.currency_code}
                value={currency.currency_code}
              >
                {currency.currency_code.toUpperCase()}
              </Select.Item>
            ))}
          </SelectField>
        </Field>
        <Field
          label="Credit limit"
          htmlFor="credit_limit"
          error={errors.credit_limit?.message}
        >
          <Input
            id="credit_limit"
            type="number"
            min={0}
            step="0.01"
            {...register("credit_limit")}
          />
        </Field>
        <Field label="Terms" htmlFor="terms_days" error={errors.terms_days?.message}>
          <SelectField control={control} name="terms_days">
            {termsOptions(credit?.terms_days).map((days) => (
              <Select.Item key={days} value={String(days)}>
                Net {days}
              </Select.Item>
            ))}
          </SelectField>
        </Field>
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <RouteDrawer.Close asChild>
          <Button size="small" variant="secondary" type="button">
            Cancel
          </Button>
        </RouteDrawer.Close>
        <Button size="small" type="submit" isLoading={isPending}>
          Save
        </Button>
      </RouteDrawer.Footer>
    </form>
  )
}
