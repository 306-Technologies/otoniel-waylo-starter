import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { Input } from "@waylo-commerce/ui/components/input"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { currencySymbolMap } from "@/lib/constants"
import { updateCompany } from "@/lib/data/companies"
import {
  AccountCard,
  Field,
  FieldRow,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SMALL_BUTTON,
} from "@/modules/account/components/account-card"
import type { ModuleCompany, StoreUpdateCompany } from "@/types"
import { useState, type ChangeEvent, type FormEvent } from "react"

export const COMPANY_STATUS: Record<
  ModuleCompany["status"],
  { label: string; color: "green" | "orange" | "red" }
> = {
  active: { label: "Active", color: "green" },
  pending: { label: "Pending", color: "orange" },
  suspended: { label: "Suspended", color: "red" },
}

const STATUS_NOTES: Record<ModuleCompany["status"], string | null> = {
  active: null,
  pending:
    "Your company is awaiting approval. You can edit it once it is approved.",
  suspended: "Your company is suspended. Contact us to restore it.",
}

/** The company's name and contact details (Figma "Card/Company details"). */
const CompanyCard = ({
  company,
  canEdit,
}: {
  company: ModuleCompany
  canEdit: boolean
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const initial: StoreUpdateCompany = {
    name: company.name,
    email: company.email,
    phone: company.phone,
    tax_id: company.tax_id,
  }
  const [data, setData] = useState(initial)

  const editable = canEdit && company.status === "active"
  const statusNote = STATUS_NOTES[company.status]
  const status = COMPANY_STATUS[company.status]

  const set =
    (key: keyof StoreUpdateCompany) => (event: ChangeEvent<HTMLInputElement>) =>
      setData({ ...data, [key]: event.target.value })

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    try {
      await updateCompany({
        ...data,
        phone: data.phone || null,
        tax_id: data.tax_id || null,
      })
      toast.success("Company updated")
      setIsEditing(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error updating company"
      )
    } finally {
      setIsSaving(false)
    }
  }

  const input = (key: keyof StoreUpdateCompany, label: string) => (
    <Field label={label}>
      <Input
        className="w-full"
        aria-label={label}
        name={key}
        value={data[key] ?? ""}
        onChange={set(key)}
      />
    </Field>
  )

  if (isEditing) {
    return (
      <AccountCard title="Company details" testId="company-card">
        <form onSubmit={save} className="flex flex-col gap-3">
          <FieldRow>
            {input("name", "Company name")}
            {input("email", "Email")}
          </FieldRow>
          <FieldRow>
            {input("phone", "Phone")}
            {input("tax_id", "Tax ID")}
          </FieldRow>
          <div className="flex justify-end gap-2 pb-1">
            <button
              type="button"
              onClick={() => {
                setData(initial)
                setIsEditing(false)
              }}
              disabled={isSaving}
              className={SECONDARY_BUTTON}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={PRIMARY_BUTTON}
            >
              {isSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </AccountCard>
    )
  }

  const edit = () => setIsEditing(true)
  const missing = (label: string, action: string) => (
    <Field label={label} muted>
      Not added
      {editable && (
        <button type="button" onClick={edit} className={SMALL_BUTTON}>
          {action}
        </button>
      )}
    </Field>
  )

  return (
    <AccountCard
      title="Company details"
      testId="company-card"
      action={
        editable && (
          <button type="button" onClick={edit} className={SMALL_BUTTON}>
            Edit
          </button>
        )
      }
    >
      <div className="flex flex-col">
        <FieldRow>
          <Field label="Company name">{company.name}</Field>
          <Field label="Email">{company.email}</Field>
        </FieldRow>
        <FieldRow>
          {company.phone ? (
            <Field label="Phone">{company.phone}</Field>
          ) : (
            missing("Phone", "Add")
          )}
          {company.tax_id ? (
            <Field label="Tax ID">{company.tax_id}</Field>
          ) : (
            missing("Tax ID", "Add")
          )}
        </FieldRow>
        <FieldRow>
          <Field label="Currency">
            {company.currency_code.toUpperCase()}
            {currencySymbolMap[company.currency_code] &&
              ` (${currencySymbolMap[company.currency_code]})`}
          </Field>
          <Field label="Status">
            <StatusBadge color={status.color}>{status.label}</StatusBadge>
          </Field>
        </FieldRow>
      </div>
      {statusNote && (
        <p className="rounded-xl bg-muted px-3.5 py-2.5 text-ui text-muted-foreground">
          {statusNote}
        </p>
      )}
    </AccountCard>
  )
}

export default CompanyCard
