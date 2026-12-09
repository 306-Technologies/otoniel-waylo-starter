import { standardSchemaResolver } from "@hookform/resolvers/standard-schema"
import { RouteFocusModal, useRouteModal } from "@medusajs/dashboard/components"
import { Plus, Trash } from "@medusajs/icons"
import { Button, Heading, IconButton, Input, Label, Select, Text, toast } from "@medusajs/ui"
import { Field } from "@waylo-commerce/admin-ui"
import { useEffect, useRef } from "react"
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form"
import { useSetPriceTiers } from "../mutations"
import { usePriceListOptions, useStoreCurrencies, useVariantPriceTiers } from "../queries"
import {
  emptyTierRow,
  PriceTierFormSchema,
  type PriceTierFormValues,
  toSetPriceTiers,
  toTierRows,
} from "../schemas/price-tier-form.schema"
import type { PriceListOption, PriceTier } from "../types"

type Selection = { price_list_id: string; currency_code: string }

export const PriceTiersModal = ({
  productId,
  variantId,
  selection,
}: {
  productId: string
  variantId: string
  selection: Selection
}) => {
  const tiers = useVariantPriceTiers(variantId)
  const priceLists = usePriceListOptions()
  const currencies = useStoreCurrencies()
  const isError = tiers.isError || priceLists.isError || currencies.isError
  const isPending = tiers.isPending || priceLists.isPending || currencies.isPending

  return (
    <RouteFocusModal prev={`/products/${productId}/variants/${variantId}`}>
      {isError ? (
        <RouteFocusModal.Body className="px-6 py-16">
          <Text className="text-ui-fg-error">Couldn't load price tiers.</Text>
        </RouteFocusModal.Body>
      ) : isPending ? null : (
        <PriceTiersForm
          variantId={variantId}
          selection={selection}
          tiers={tiers.data.price_tiers}
          priceLists={priceLists.data}
          currencies={currencies.data}
        />
      )}
    </RouteFocusModal>
  )
}

const tiersIn = (tiers: PriceTier[], { price_list_id, currency_code }: Selection) =>
  tiers.filter((tier) => tier.price_list.id === price_list_id && tier.currency_code === currency_code)

const PriceTiersForm = ({
  variantId,
  selection,
  tiers,
  priceLists,
  currencies,
}: {
  variantId: string
  selection: Selection
  tiers: PriceTier[]
  priceLists: PriceListOption[]
  currencies: string[]
}) => {
  const { handleSuccess } = useRouteModal()
  const save = useSetPriceTiers(variantId)
  const editing = Boolean(selection.price_list_id && selection.currency_code)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PriceTierFormValues>({
    resolver: standardSchemaResolver(PriceTierFormSchema),
    defaultValues: {
      ...selection,
      currency_code: selection.currency_code || (currencies.length === 1 ? currencies[0] : ""),
      tiers: toTierRows(tiersIn(tiers, selection)),
    },
  })
  const rows = useFieldArray({ control, name: "tiers" })
  const [priceListId, currencyCode] = useWatch({ control, name: ["price_list_id", "currency_code"] })

  const chosen = useRef(`${priceListId}:${currencyCode}`)
  useEffect(() => {
    const key = `${priceListId}:${currencyCode}`
    if (chosen.current === key) {
      return
    }
    chosen.current = key
    rows.replace(toTierRows(tiersIn(tiers, { price_list_id: priceListId, currency_code: currencyCode })))
  }, [priceListId, currencyCode, tiers, rows])

  const onSubmit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync(toSetPriceTiers(values))
      toast.success("Price tiers saved")
      handleSuccess()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save price tiers")
    }
  })

  return (
    <form noValidate onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
      <RouteFocusModal.Header />
      <RouteFocusModal.Body className="flex flex-1 justify-center overflow-y-auto px-6 py-16">
        <div className="flex w-full max-w-[720px] flex-col gap-y-8">
          <div>
            <RouteFocusModal.Title asChild>
              <Heading level="h1">Price tiers</Heading>
            </RouteFocusModal.Title>
            <RouteFocusModal.Description asChild>
              <Text size="small" className="text-ui-fg-subtle">
                Set lower unit prices for larger quantities.
              </Text>
            </RouteFocusModal.Description>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Price list" htmlFor="price_list_id" error={errors.price_list_id?.message}>
              <Controller
                control={control}
                name="price_list_id"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={editing}>
                    <Select.Trigger id="price_list_id">
                      <Select.Value placeholder="Choose a price list" />
                    </Select.Trigger>
                    <Select.Content>
                      {priceLists.map((list) => (
                        <Select.Item key={list.id} value={list.id}>
                          {list.title}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                )}
              />
            </Field>
            <Field label="Currency" htmlFor="currency_code" error={errors.currency_code?.message}>
              <Controller
                control={control}
                name="currency_code"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={editing}>
                    <Select.Trigger id="currency_code">
                      <Select.Value placeholder="Choose a currency" />
                    </Select.Trigger>
                    <Select.Content>
                      {currencies.map((code) => (
                        <Select.Item key={code} value={code}>
                          {code.toUpperCase()}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                )}
              />
            </Field>
          </div>
          <div className="flex flex-col gap-y-3">
            {rows.fields.length > 0 && (
              <div className="flex items-center gap-x-2">
                <div className="grid flex-1 grid-cols-3 gap-x-2">
                  <Label size="small" weight="plus">
                    Min quantity
                  </Label>
                  <Label size="small" weight="plus">
                    Max quantity
                  </Label>
                  <Label size="small" weight="plus">
                    Unit price
                  </Label>
                </div>
                <div className="size-7 shrink-0" />
              </div>
            )}
            {rows.fields.map((row, index) => {
              const error = errors.tiers?.[index]
              const message = error?.min_quantity?.message ?? error?.max_quantity?.message ?? error?.amount?.message
              const n = index + 1
              return (
                <div key={row.id} className="flex flex-col gap-y-1">
                  <div className="flex items-center gap-x-2">
                    <div className="grid flex-1 grid-cols-3 gap-x-2">
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        aria-label={`Tier ${n} min quantity`}
                        aria-invalid={Boolean(error?.min_quantity)}
                        {...register(`tiers.${index}.min_quantity`)}
                      />
                      <Input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="No limit"
                        aria-label={`Tier ${n} max quantity`}
                        aria-invalid={Boolean(error?.max_quantity)}
                        {...register(`tiers.${index}.max_quantity`)}
                      />
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        aria-label={`Tier ${n} unit price`}
                        aria-invalid={Boolean(error?.amount)}
                        {...register(`tiers.${index}.amount`)}
                      />
                    </div>
                    <IconButton
                      size="small"
                      variant="transparent"
                      type="button"
                      aria-label={`Remove tier ${n}`}
                      onClick={() => rows.remove(index)}
                    >
                      <Trash />
                    </IconButton>
                  </div>
                  {message && (
                    <Text size="xsmall" className="text-ui-fg-error">
                      {message}
                    </Text>
                  )}
                </div>
              )
            })}
            {!rows.fields.length && (
              <Text size="small" className="text-ui-fg-subtle">
                Saving without tiers removes them from this price list.
              </Text>
            )}
            <div>
              <Button size="small" variant="secondary" type="button" onClick={() => rows.append(emptyTierRow())}>
                <Plus />
                Add tier
              </Button>
            </div>
          </div>
        </div>
      </RouteFocusModal.Body>
      <RouteFocusModal.Footer>
        <div className="flex items-center justify-end gap-x-2">
          <RouteFocusModal.Close asChild>
            <Button size="small" variant="secondary" type="button">
              Cancel
            </Button>
          </RouteFocusModal.Close>
          <Button size="small" type="submit" isLoading={save.isPending}>
            Save
          </Button>
        </div>
      </RouteFocusModal.Footer>
    </form>
  )
}
