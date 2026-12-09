import { ArrowUpTray, DocumentText } from "@medusajs/icons"
import { clx, Text } from "@medusajs/ui"
import { useState, type DragEvent } from "react"

type FileDropProps = { value: File | null; onChange: (file: File | null) => void; invalid: boolean }

const size = (bytes: number) => (bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`)

export const FileDrop = ({ value, onChange, invalid }: FileDropProps) => {
  const [dragging, setDragging] = useState(false)

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    onChange(event.dataTransfer.files[0] ?? null)
  }

  return (
    <label
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={clx(
        "flex cursor-pointer flex-col items-center gap-y-2 rounded-lg border border-dashed p-8 text-center transition-all",
        dragging ? "border-ui-border-interactive bg-ui-bg-highlight" : "border-ui-border-base bg-ui-bg-field",
        invalid && "border-ui-tag-red-border",
      )}
    >
      <input
        type="file"
        accept=".csv,.txt,text/csv"
        className="sr-only"
        onChange={(event) => onChange(event.target.files?.[0] ?? null)}
      />
      {value ? (
        <>
          <DocumentText className="text-ui-fg-subtle" />
          <Text size="small" weight="plus">
            {value.name}
          </Text>
          <Text size="xsmall" className="text-ui-fg-subtle">
            {size(value.size)}
          </Text>
        </>
      ) : (
        <>
          <ArrowUpTray className="text-ui-fg-subtle" />
          <Text size="small" weight="plus">
            Drop a CSV file here or click to upload
          </Text>
          <Text size="xsmall" className="text-ui-fg-subtle">
            UTF-8, up to 20 MB
          </Text>
        </>
      )}
    </label>
  )
}
