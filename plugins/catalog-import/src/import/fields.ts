import type { FormatField } from "./types"

export const OPTION_SLOTS = [1, 2, 3]

export function optionFields(column: (slot: number, part: "Name" | "Value") => string): FormatField[] {
  return OPTION_SLOTS.flatMap((slot) => [
    {
      key: `option_${slot}_name`,
      label: `Option ${slot} name`,
      level: "product" as const,
      required: false,
      multiple: false,
      column: column(slot, "Name"),
      description: "For example Size.",
    },
    {
      key: `option_${slot}_value`,
      label: `Option ${slot} value`,
      level: "variant" as const,
      required: false,
      multiple: false,
      column: column(slot, "Value"),
      description: "For example M. Each variant's combination must be unique.",
    },
  ])
}
