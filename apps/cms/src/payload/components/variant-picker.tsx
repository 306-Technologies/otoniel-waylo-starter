"use client"

import type { TextFieldClientComponent } from "payload"

import {
  Banner,
  FieldDescription,
  FieldError,
  FieldLabel,
  Select,
  ShimmerEffect,
  useField,
  useFormFields,
} from "@payloadcms/ui"
import { useEffect, useMemo, useState } from "react"

import { MAX_QUICK_ORDER_VARIANTS } from "../content-rules"

type Variant = { medusaId: string; title: string; sku: string | null }
type Option = { label: string; value: string }

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value)

const idOf = (value: unknown): number | null => {
  if (typeof value === "number") return value
  return isRecord(value) && typeof value.id === "number" ? value.id : null
}

const toVariants = (value: unknown): Variant[] =>
  Array.isArray(value)
    ? value.flatMap((variant): Variant[] =>
        isRecord(variant) && typeof variant.medusaId === "string"
          ? [
              {
                medusaId: variant.medusaId,
                title: typeof variant.title === "string" ? variant.title : "",
                sku: typeof variant.sku === "string" ? variant.sku : null,
              },
            ]
          : [],
      )
    : []

// The SKU is part of the label, so the select's own search finds it.
const labelOf = (variant: Variant) =>
  [variant.title, variant.sku].filter(Boolean).join(" · ") || variant.medusaId

const valuesOf = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).flatMap((option) =>
    isRecord(option) && typeof option.value === "string" ? [option.value] : [],
  )

/**
 * Picks variants of the product chosen in the sibling `product` field, with Payload's own
 * multi-select: search by name or SKU, drag to reorder. The value is their Medusa ids, in
 * order. The server keeps only ids of that product (quick-order.ts), so this is a convenience,
 * not a check.
 */
export const VariantPicker: TextFieldClientComponent = ({ field, path }) => {
  const { value, setValue, showError, errorMessage } = useField<string[]>({
    path,
  })
  const productPath = path.replace(/variantIds$/, "product")
  const productId = useFormFields(([fields]) =>
    idOf(fields[productPath]?.value),
  )

  // The last load, for the product it was made for. A load for another product (or none yet)
  // means this product's variants are on their way.
  const [loaded, setLoaded] = useState<{
    productId: number
    variants: Variant[] | null
  } | null>(null)

  useEffect(() => {
    if (productId === null) return
    const controller = new AbortController()
    const params = new URLSearchParams({
      depth: "0",
      "select[variants]": "true",
    })
    fetch(`/api/catalog-products/${productId}?${params}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json() as Promise<unknown>
      })
      .then((doc) =>
        setLoaded({
          productId,
          variants: toVariants(isRecord(doc) ? doc.variants : null),
        }),
      )
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ productId, variants: null })
      })
    return () => controller.abort()
  }, [productId])

  const current = productId !== null && loaded?.productId === productId
  const variants = useMemo(
    () => (current && loaded.variants ? loaded.variants : []),
    [current, loaded],
  )
  const options = useMemo<Option[]>(
    () =>
      variants.map((variant) => ({
        label: labelOf(variant),
        value: variant.medusaId,
      })),
    [variants],
  )
  const selected = useMemo<Option[]>(() => {
    const byId = new Map(options.map((option) => [option.value, option]))
    return (Array.isArray(value) ? value : []).map(
      (id) =>
        byId.get(id) ?? { label: `${id} (not on this product)`, value: id },
    )
  }, [options, value])

  const full = selected.length >= MAX_QUICK_ORDER_VARIANTS
  const description =
    typeof field.admin?.description === "string"
      ? field.admin.description
      : undefined

  let body: React.ReactNode
  if (productId === null) {
    body = <Banner type="info">Pick a product first.</Banner>
  } else if (!current) {
    body = <ShimmerEffect height="40px" />
  } else if (loaded.variants === null) {
    body = (
      <Banner type="error">
        Couldn&apos;t load this product&apos;s variants. Reload the page to try
        again.
      </Banner>
    )
  } else if (!variants.length) {
    body = <Banner type="info">This product has no variants.</Banner>
  } else {
    body = (
      <Select
        isMulti
        isSortable
        isClearable
        showError={showError}
        options={full ? [] : options}
        value={selected}
        onChange={(next) => setValue(valuesOf(next))}
        placeholder={`Search ${variants.length} variants by name or SKU`}
        noOptionsMessage={() =>
          full
            ? `${MAX_QUICK_ORDER_VARIANTS} variants is the maximum`
            : "No variants match"
        }
      />
    )
  }

  return (
    <div
      className="field-type"
      style={{ marginBottom: "var(--spacing-field)" }}
    >
      <FieldLabel label={field.label} path={path} />
      <div style={{ position: "relative" }}>
        <FieldError path={path} message={errorMessage} showError={showError} />
        {body}
      </div>
      <FieldDescription
        path={path}
        description={
          current && variants.length
            ? `${selected.length} of ${variants.length} picked (max ${MAX_QUICK_ORDER_VARIANTS}). ${description ?? ""}`.trim()
            : description
        }
      />
    </div>
  )
}
