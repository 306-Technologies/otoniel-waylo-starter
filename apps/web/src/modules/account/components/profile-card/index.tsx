import { Input } from "@waylo-commerce/ui/components/input"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { updateCustomer } from "@/lib/data/customer"
import {
  AccountCard,
  Field,
  FieldRow,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
  SMALL_BUTTON,
} from "@/modules/account/components/account-card"
import type { B2BCustomer } from "@/types/global"
import type { HttpTypes } from "@medusajs/types"
import { useState, type FormEvent } from "react"

/** The buyer's name, email and phone, edited in place (Figma "Card/Details"). */
const ProfileCard = ({ customer }: { customer: B2BCustomer }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const initial: HttpTypes.StoreUpdateCustomer = {
    first_name: customer.first_name,
    last_name: customer.last_name,
    phone: customer.phone,
  }
  const [data, setData] = useState(initial)

  const set =
    (key: keyof HttpTypes.StoreUpdateCustomer) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setData({ ...data, [key]: event.target.value })

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    try {
      await updateCustomer(data)
      toast.success("Details saved")
      setIsEditing(false)
    } catch {
      toast.error("Couldn't save your details")
    } finally {
      setIsSaving(false)
    }
  }

  const cancel = () => {
    setData(initial)
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <AccountCard title="Details" testId="profile-card">
        <form onSubmit={save} className="flex flex-col gap-3">
          <FieldRow>
            <Field label="First name">
              <Input
                className="w-full"
                aria-label="First name"
                name="first_name"
                autoComplete="given-name"
                value={data.first_name ?? ""}
                onChange={set("first_name")}
              />
            </Field>
            <Field label="Last name">
              <Input
                className="w-full"
                aria-label="Last name"
                name="last_name"
                autoComplete="family-name"
                value={data.last_name ?? ""}
                onChange={set("last_name")}
              />
            </Field>
          </FieldRow>
          <FieldRow>
            <Field label="Email" muted>
              {customer.email}
            </Field>
            <Field label="Phone">
              <Input
                className="w-full"
                aria-label="Phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={data.phone ?? ""}
                onChange={set("phone")}
              />
            </Field>
          </FieldRow>
          <div className="flex justify-end gap-2 pb-1">
            <button
              type="button"
              onClick={cancel}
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

  return (
    <AccountCard
      title="Details"
      testId="profile-card"
      action={
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className={SMALL_BUTTON}
        >
          Edit
        </button>
      }
    >
      <div className="flex flex-col">
        <FieldRow>
          <Field label="First name" muted={!customer.first_name}>
            {customer.first_name || "Not added"}
          </Field>
          <Field label="Last name" muted={!customer.last_name}>
            {customer.last_name || "Not added"}
          </Field>
        </FieldRow>
        <FieldRow>
          <Field label="Email">{customer.email}</Field>
          {customer.phone ? (
            <Field label="Phone">{customer.phone}</Field>
          ) : (
            <Field label="Phone" muted>
              Not added
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className={SMALL_BUTTON}
              >
                Add phone
              </button>
            </Field>
          )}
        </FieldRow>
      </div>
    </AccountCard>
  )
}

export default ProfileCard
