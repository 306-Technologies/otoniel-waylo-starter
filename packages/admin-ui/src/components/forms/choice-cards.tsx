import { RadioGroup, Text } from "@medusajs/ui"

export type ChoiceCardOption<T extends string> = {
  value: T
  label: string
  description: string
}

export type ChoiceCardsProps<T extends string> = {
  value: T
  onValueChange: (value: T) => void
  options: ChoiceCardOption<T>[]
  error?: string
  "aria-label"?: string
}

/** Radio choices as full-width cards, one per row, with a description each. */
export const ChoiceCards = <T extends string>({
  value,
  onValueChange,
  options,
  error,
  "aria-label": ariaLabel,
}: ChoiceCardsProps<T>) => (
  <div className="flex flex-col gap-y-2">
    <RadioGroup
      value={value}
      aria-label={ariaLabel}
      onValueChange={(next) => {
        const option = options.find((entry) => entry.value === next)
        if (option) {
          onValueChange(option.value)
        }
      }}
      className="flex flex-col gap-y-3"
    >
      {options.map((option) => (
        <RadioGroup.ChoiceBox
          key={option.value}
          value={option.value}
          label={option.label}
          description={option.description}
        />
      ))}
    </RadioGroup>
    {error && (
      <Text size="small" className="text-ui-fg-error">
        {error}
      </Text>
    )}
  </div>
)
