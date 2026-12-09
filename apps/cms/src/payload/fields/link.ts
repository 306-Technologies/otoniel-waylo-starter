import type {
  ArrayField,
  Field,
  GroupField,
  TextFieldSingleValidation,
} from "payload"

import { LINK_APPEARANCES, validateHref } from "../content-rules"

// Payload returns null for an empty array; the contract always has a list.
export const alwaysArray = ({ value }: { value?: unknown }): unknown[] =>
  Array.isArray(value) ? value : []

const HREF_DESCRIPTION =
  "A storefront path without the country code (/store), an anchor on this page (#faq), or an https://, mailto: or tel: link."

const APPEARANCE_LABELS: Record<(typeof LINK_APPEARANCES)[number], string> = {
  primary: "Primary button",
  outline: "Outline button",
  link: "Text link",
}

const linkFields = (required: boolean): Field[] => [
  {
    type: "row",
    fields: [
      {
        name: "label",
        type: "text",
        required,
        validate: required
          ? undefined
          : (((value, { siblingData }) => {
              const href = (siblingData as { href?: string | null }).href
              return href && !value ? "Enter a label for this link." : true
            }) as TextFieldSingleValidation),
      },
      {
        name: "href",
        label: "Link",
        type: "text",
        required,
        admin: { description: HREF_DESCRIPTION },
        validate: ((value, { siblingData }) => {
          if (!required && !value) {
            const label = (siblingData as { label?: string | null }).label
            return label ? "Enter a link for this label." : true
          }
          return validateHref(value)
        }) as TextFieldSingleValidation,
      },
    ],
  },
  {
    type: "row",
    fields: [
      {
        name: "appearance",
        type: "select",
        required: true,
        defaultValue: "primary",
        options: LINK_APPEARANCES.map((value) => ({
          value,
          label: APPEARANCE_LABELS[value],
        })),
      },
      {
        name: "newTab",
        label: "Open in a new tab",
        type: "checkbox",
        required: true,
        defaultValue: false,
      },
    ],
  },
]

// Up to `maxRows` links, each with a label, an allowlisted href, appearance and new-tab flag.
export const linksField = ({
  minRows,
  maxRows,
}: {
  minRows?: number
  maxRows: number
}): ArrayField => ({
  name: "links",
  type: "array",
  minRows,
  maxRows,
  labels: { singular: "Link", plural: "Links" },
  fields: linkFields(true),
  hooks: { afterRead: [alwaysArray] },
})

// One optional link. Payload always stores a group, so the pages collection's afterRead hook
// (`emptyLinksToNull`) returns null when the label and link are empty, as the contract expects.
export const optionalLinkField = (name: string, label: string): GroupField => ({
  name,
  label,
  type: "group",
  fields: linkFields(false),
})

type MaybeLink = { label?: string | null; href?: string | null } | null

export const isEmptyLink = (link: unknown): boolean => {
  const value = link as MaybeLink | undefined
  return !value?.label || !value?.href
}
