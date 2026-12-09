import { Trash } from "@medusajs/icons";
import { Button, IconButton, Input, Select, Text } from "@medusajs/ui";
import {
  Controller,
  useFieldArray,
  useFormContext,
  useWatch,
} from "react-hook-form";
import { OPERATOR_LABELS } from "../labels";
import type { AutomationFormValues } from "../schemas/automation-form.schema";
import type { AutomationConditionOperator, AutomationEvent } from "../types";

const OPERATORS = Object.keys(OPERATOR_LABELS).filter(
  (key): key is AutomationConditionOperator => key in OPERATOR_LABELS,
);

export const ConditionsFields = ({ event }: { event?: AutomationEvent }) => {
  const { control, register, formState } =
    useFormContext<AutomationFormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: "rules" });
  const rules = useWatch({ control, name: "rules" });
  const fieldOptions = event?.fields ?? [];

  return (
    <div className="flex flex-col gap-y-3">
      {fields.length > 1 && (
        <div className="flex items-center gap-x-2">
          <Text size="small">Run when</Text>
          <Controller
            control={control}
            name="match"
            render={({ field }) => (
              <Select
                size="small"
                value={field.value}
                onValueChange={field.onChange}
              >
                <Select.Trigger className="w-fit" aria-label="Match all or any condition">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="all">all</Select.Item>
                  <Select.Item value="any">any</Select.Item>
                </Select.Content>
              </Select>
            )}
          />
          <Text size="small">of these match</Text>
        </div>
      )}
      {fields.map((entry, index) => {
        const error = formState.errors.rules?.[index]
        const n = index + 1;
        const operator = rules?.[index]?.operator;
        return (
          <div key={entry.id} className="flex flex-col gap-y-1">
            <div className="flex items-center gap-x-2">
              <Controller
                control={control}
                name={`rules.${index}.field`}
                render={({ field }) => (
                  <div className="flex-1">
                    <Select
                      size="small"
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <Select.Trigger>
                        <Select.Value placeholder="Field" />
                      </Select.Trigger>
                      <Select.Content>
                        {fieldOptions.map((option) => (
                          <Select.Item key={option.key} value={option.key}>
                            {option.label}
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select>
                  </div>
                )}
              />
              <Controller
                control={control}
                name={`rules.${index}.operator`}
                render={({ field }) => (
                  <Select
                    size="small"
                    value={field.value}
                    onValueChange={field.onChange}
                  >
                    <Select.Trigger className="w-[160px] shrink-0" aria-label={`Condition ${n} operator`}>
                      <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                      {OPERATORS.map((key) => (
                        <Select.Item key={key} value={key}>
                          {OPERATOR_LABELS[key]}
                        </Select.Item>
                      ))}
                    </Select.Content>
                  </Select>
                )}
              />
              <Input
                className="flex-1"
                size="small"
                aria-label={`Condition ${n} value`}
                disabled={operator === "exists"}
                placeholder={operator === "in" ? "a, b, c" : "Value"}
                {...register(`rules.${index}.value`)}
              />
              <IconButton
                size="small"
                variant="transparent"
                type="button"
                onClick={() => remove(index)}
              >
                <Trash />
              </IconButton>
            </div>
            {(error?.field?.message || error?.value?.message) && (
              <Text size="xsmall" className="text-ui-fg-error">
                {error.field?.message ?? error.value?.message}
              </Text>
            )}
          </div>
        );
      })}
      {!fields.length && (
        <Text size="small" className="text-ui-fg-subtle">
          No conditions: it runs on every event.
        </Text>
      )}
      <div>
        <Button
          size="small"
          variant="secondary"
          type="button"
          disabled={!fieldOptions.length}
          onClick={() => append({ field: "", operator: "eq", value: "" })}
        >
          Add condition
        </Button>
      </div>
    </div>
  );
};
