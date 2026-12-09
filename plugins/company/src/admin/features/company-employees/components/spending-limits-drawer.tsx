import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteDrawer, useRouteModal } from "@medusajs/dashboard/components"
import { Trash } from "@medusajs/icons"
import {
  Button,
  Heading,
  IconButton,
  Input,
  Select,
  Text,
  toast,
} from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { Controller, useForm } from "react-hook-form"
import { useStoreCurrencies } from "../../companies/queries"
import { EmployeeSpendingLine } from "../../company-widgets/components/employee-spending-line"
import { useDeleteSpendingLimit, useSetSpendingLimit } from "../mutations"
import {
  DEFAULT_PERIOD,
  SPENDING_PERIODS,
  SpendingLimitFormSchema,
  toSpendingLimitBody,
  type SpendingLimitFormValues,
} from "../schemas/spending-limit-form.schema"
import type { Employee } from "../types"

export const SpendingLimitsDrawer = ({
  companyId,
  defaultCurrency,
  employee,
}: {
  companyId: string
  defaultCurrency: string
  employee: Employee
}) => {
  const { handleSuccess } = useRouteModal()
  const setLimit = useSetSpendingLimit(companyId)
  const deleteLimit = useDeleteSpendingLimit(companyId)
  const { data: currencies = [] } = useStoreCurrencies()
  const form = useForm<SpendingLimitFormValues>({
    resolver: standardSchemaResolver(SpendingLimitFormSchema),
    defaultValues: {
      currency_code: defaultCurrency,
      amount: "",
      period: DEFAULT_PERIOD,
    },
  })
  const {
    register,
    control,
    formState: { errors },
  } = form

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await setLimit.mutateAsync({
        id: employee.id,
        body: toSpendingLimitBody(values),
      })
      toast.success("Spending limit saved")
      handleSuccess()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't save the limit"
      )
    }
  })

  const removeLimit = async (currencyCode: string) => {
    try {
      await deleteLimit.mutateAsync({ id: employee.id, currencyCode })
      toast.success("Spending limit removed")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Couldn't remove the limit"
      )
    }
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col">
      <RouteDrawer.Header>
        <RouteDrawer.Title>Spending limits</RouteDrawer.Title>
        <RouteDrawer.Description>
          {employee.customer?.email ?? employee.id}
        </RouteDrawer.Description>
      </RouteDrawer.Header>
      <RouteDrawer.Body className="flex flex-col gap-y-8 overflow-y-auto">
        <div className="flex flex-col gap-y-2">
          <Heading level="h3">Current limits</Heading>
          {employee.spending_limits.length === 0 ? (
            <Text size="small" className="text-ui-fg-subtle">
              No limits.
            </Text>
          ) : (
            employee.spending_limits.map((limit) => (
              <div
                key={limit.id}
                className="flex items-center justify-between gap-x-2"
              >
                <div className="flex-1">
                  <EmployeeSpendingLine
                    companyId={companyId}
                    employeeId={employee.id}
                    currencyCode={limit.currency_code}
                  />
                </div>
                <IconButton
                  size="small"
                  variant="transparent"
                  type="button"
                  aria-label={`Remove the ${limit.currency_code.toUpperCase()} limit`}
                  onClick={() => removeLimit(limit.currency_code)}
                >
                  <Trash />
                </IconButton>
              </div>
            ))
          )}
        </div>
        <div className="flex flex-col gap-y-4">
          <Heading level="h3">Set a limit</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            Replaces any limit in the same currency.
          </Text>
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
                    <Select.Value />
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
          <Field label="Amount" htmlFor="amount" error={errors.amount?.message}>
            <Input
              id="amount"
              type="number"
              min={0}
              step="0.01"
              {...register("amount")}
            />
          </Field>
          <Field label="Resets" htmlFor="period">
            <Controller
              control={control}
              name="period"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <Select.Trigger id="period">
                    <Select.Value />
                  </Select.Trigger>
                  <Select.Content>
                    <Select.Item value={DEFAULT_PERIOD}>
                      Company default
                    </Select.Item>
                    {SPENDING_PERIODS.map((period) => (
                      <Select.Item key={period.value} value={period.value}>
                        {period.label}
                      </Select.Item>
                    ))}
                  </Select.Content>
                </Select>
              )}
            />
          </Field>
        </div>
      </RouteDrawer.Body>
      <RouteDrawer.Footer>
        <RouteDrawer.Close asChild>
          <Button size="small" variant="secondary" type="button">
            Cancel
          </Button>
        </RouteDrawer.Close>
        <Button size="small" type="submit" isLoading={setLimit.isPending}>
          Save
        </Button>
      </RouteDrawer.Footer>
    </form>
  )
}
