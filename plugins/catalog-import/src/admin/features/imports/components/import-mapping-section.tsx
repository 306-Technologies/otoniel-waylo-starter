import { Combobox } from "@medusajs/dashboard/components"
import { Badge, Button, Container, Heading, Select, Text, toast } from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"
import { useUpdateImportMapping } from "../mutations"
import { useImportFormats } from "../queries"
import type { Import, ImportField, ImportMapping } from "../types"

const NONE = "__none"

const columnsOf = (value: ImportMapping[string] | undefined): string[] =>
  value === null || value === undefined ? [] : Array.isArray(value) ? value : [value]

const same = (a: ImportMapping, b: ImportMapping) => JSON.stringify(a) === JSON.stringify(b)

type FieldRowProps = {
  field: ImportField
  columns: string[]
  value: ImportMapping[string] | undefined
  missing: boolean
  disabled: boolean
  onChange: (value: ImportMapping[string]) => void
}

const FieldRow = ({ field, columns, value, missing, disabled, onChange }: FieldRowProps) => {
  const options = columns.map((column) => ({ label: column, value: column }))
  return (
    <div className="grid grid-cols-1 gap-3 px-6 py-4 md:grid-cols-2 md:items-center">
      <div className="flex min-w-0 flex-col gap-y-1">
        <div className="flex items-center gap-x-2">
          <Text size="small" weight="plus">
            {field.label}
          </Text>
          {field.required && (
            <Badge size="2xsmall" color={missing ? "red" : "grey"}>
              Required
            </Badge>
          )}
        </div>
        <Text size="xsmall" className="text-ui-fg-subtle">
          {[field.column && `Usually "${field.column}".`, field.description].filter(Boolean).join(" ")}
        </Text>
      </div>
      {field.multiple ? (
        <Combobox<string[]>
          value={columnsOf(value)}
          onChange={(next) => onChange(next && next.length ? next : null)}
          options={options}
          displayMode="chips"
          disabled={disabled}
          placeholder="Not mapped"
        />
      ) : (
        <Select
          value={columnsOf(value)[0] ?? NONE}
          onValueChange={(next) => onChange(next === NONE ? null : next)}
          disabled={disabled}
        >
          <Select.Trigger aria-invalid={missing}>
            <Select.Value />
          </Select.Trigger>
          <Select.Content>
            <Select.Item value={NONE}>Not mapped</Select.Item>
            {columns.map((column) => (
              <Select.Item key={column} value={column}>
                {column}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      )}
    </div>
  )
}

export const ImportMappingSection = ({ importRecord }: { importRecord: Import }) => {
  const { data } = useImportFormats()
  const update = useUpdateImportMapping(importRecord.id)
  const [draft, setDraft] = useState<ImportMapping>(importRecord.mapping)
  const editable = importRecord.status === "mapping" || importRecord.status === "previewed"
  const fields = useMemo(
    () => data?.formats.find((format) => format.platform === importRecord.platform)?.fields ?? [],
    [data, importRecord.platform],
  )
  const missing = fields.filter((field) => field.required && !columnsOf(draft[field.key]).length)

  useEffect(() => setDraft(importRecord.mapping), [importRecord.mapping])

  const save = async () => {
    try {
      await update.mutateAsync(draft)
      toast.success("Mapping saved")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save the mapping")
    }
  }

  const levels: { level: ImportField["level"]; title: string }[] = [
    { level: "product", title: "Product" },
    { level: "variant", title: "Variant" },
  ]

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between gap-x-4 px-6 py-4">
        <div>
          <Heading level="h2">Column mapping</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {editable
              ? "Match each field to a column in your file."
              : "The columns this import was read from."}
          </Text>
        </div>
        {editable && (
          <Button
            size="small"
            variant="secondary"
            onClick={save}
            isLoading={update.isPending}
            disabled={same(draft, importRecord.mapping) || missing.length > 0}
          >
            Save and preview again
          </Button>
        )}
      </div>
      {levels.map(({ level, title }) => (
        <div key={level} className="divide-y">
          <div className="bg-ui-bg-subtle px-6 py-2">
            <Text size="xsmall" weight="plus" className="text-ui-fg-subtle">
              {title}
            </Text>
          </div>
          {fields
            .filter((field) => field.level === level)
            .map((field) => (
              <FieldRow
                key={field.key}
                field={field}
                columns={importRecord.columns}
                value={draft[field.key]}
                missing={missing.some(({ key }) => key === field.key)}
                disabled={!editable}
                onChange={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}
              />
            ))}
        </div>
      ))}
    </Container>
  )
}
