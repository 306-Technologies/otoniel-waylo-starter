import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@waylo-commerce/ui/components/alert-dialog"
import { Input } from "@waylo-commerce/ui/components/input"
import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { toast } from "@waylo-commerce/ui/components/toaster"
import { cn } from "@waylo-commerce/ui/lib/utils"
import {
  deleteEmployee,
  deleteSpendingLimit,
  setSpendingLimit,
  updateEmployee,
} from "@/lib/data/companies"
import { FEATURES } from "@/lib/features"
import { convertToLocale } from "@/lib/util/money"
import {
  Person,
  PRIMARY_BUTTON,
  SECONDARY_BUTTON,
} from "@/modules/account/components/account-card"
import NativeSelect from "@/modules/common/components/native-select"
import type { CompanyRole, CurrentEmployee, QueryEmployee } from "@/types"
import { PencilIcon } from "lucide-react"
import { useState } from "react"

const RemoveEmployeePrompt = ({ employee }: { employee: QueryEmployee }) => {
  const [isRemoving, setIsRemoving] = useState(false)

  const handleRemove = async () => {
    setIsRemoving(true)
    try {
      await deleteEmployee(employee.id)
      toast.success("Employee removed")
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error removing employee",
      )
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className={SECONDARY_BUTTON}>
          Remove
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove Employee</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to remove{" "}
            <strong>{employee.customer?.email}</strong> from your team? They
            will no longer be able to purchase on behalf of your company.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-10 shadow-outline">
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            variant="danger"
            className="h-10 px-4 shadow-none"
            onClick={handleRemove}
            disabled={isRemoving}
          >
            Remove
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const ROLE_LABELS: Record<CompanyRole, string> = {
  owner: "Owner",
  admin: "Admin",
  buyer: "Buyer",
  viewer: "Viewer",
}

const Employee = ({
  employee,
  currentEmployee,
}: {
  employee: QueryEmployee
  currentEmployee: CurrentEmployee
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [role, setRole] = useState<CompanyRole>(employee.role)
  const currencyCode = currentEmployee.company.currency_code
  const limit = employee.spending_limits.find(
    (row) => row.currency_code === currencyCode,
  )
  const savedLimit = limit ? String(limit.amount) : ""
  const [limitInput, setLimitInput] = useState(savedLimit)

  const isCurrentUser = employee.id === currentEmployee.id
  const callerIsOwner = currentEmployee.role === "owner"
  // The backend enforces these rules too; this only hides what would fail.
  const canChange =
    !isCurrentUser &&
    currentEmployee.company.status === "active" &&
    (employee.role !== "owner" || callerIsOwner)
  const roleOptions = (Object.keys(ROLE_LABELS) as CompanyRole[]).filter(
    (option) => option !== "owner" || callerIsOwner,
  )

  const handleSubmit = async () => {
    setIsSaving(true)
    try {
      if (role !== employee.role) {
        await updateEmployee(employee.id, { role })
      }
      if (FEATURES.spendingLimits && limitInput.trim() !== savedLimit) {
        if (limitInput.trim() === "") {
          await deleteSpendingLimit(employee.id, currencyCode)
        } else {
          const amount = Number(limitInput)
          if (!Number.isFinite(amount) || amount < 0) {
            throw new Error("Enter a spending limit of 0 or more")
          }
          await setSpendingLimit(employee.id, {
            amount,
            currency_code: currencyCode,
          })
        }
      }
      toast.success("Employee updated")
      setIsEditing(false)
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error updating employee",
      )
    } finally {
      setIsSaving(false)
    }
  }

  const name =
    [employee.customer?.first_name, employee.customer?.last_name]
      .filter(Boolean)
      .join(" ") ||
    employee.customer?.email ||
    "Employee"

  const cancel = () => {
    setRole(employee.role)
    setLimitInput(savedLimit)
    setIsEditing(false)
  }

  return (
    <div className="flex flex-col border-b border-border last:border-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
        <span className="min-w-0 flex-1">
          <Person
            name={isCurrentUser ? `${name} (You)` : name}
            detail={employee.customer?.email}
          />
        </span>
        <span className="w-28">
          <StatusBadge color={employee.role === "owner" ? "orange" : "grey"}>
            {ROLE_LABELS[employee.role]}
          </StatusBadge>
        </span>
        {FEATURES.spendingLimits && (
          <span
            className={cn(
              "w-36 text-right text-sm",
              limit ? "font-medium" : "text-muted-foreground"
            )}
          >
            {limit
              ? convertToLocale({
                  amount: limit.amount,
                  currency_code: limit.currency_code,
                })
              : "No limit"}
          </span>
        )}
        <span className="flex w-8 justify-end">
          {canChange && !isEditing && (
            <button
              type="button"
              aria-label={`Edit ${name}`}
              onClick={() => setIsEditing(true)}
              className="rounded-lg p-1.5 text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:shadow-focus"
            >
              <PencilIcon aria-hidden size={14} />
            </button>
          )}
        </span>
      </div>
      {canChange && isEditing && (
        <form
          className="mb-3 flex flex-col gap-3 rounded-xl bg-muted/50 p-3"
          onSubmit={(e) => {
            e.preventDefault()
            handleSubmit()
          }}
        >
          <div className="grid gap-3 xsmall:grid-cols-2">
            <label className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Role</span>
              <NativeSelect
                className="bg-card"
                name="role"
                value={role}
                onChange={(e) => {
                  const next = roleOptions.find(
                    (option) => option === e.target.value
                  )
                  if (next) setRole(next)
                }}
              >
                {roleOptions.map((option) => (
                  <option key={option} value={option}>
                    {ROLE_LABELS[option]}
                  </option>
                ))}
              </NativeSelect>
            </label>
            {FEATURES.spendingLimits && (
              <label className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">
                  Spending limit ({currencyCode.toUpperCase()})
                </span>
                <Input
                  className="w-full bg-card"
                  name="spending_limit"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="No limit"
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                />
              </label>
            )}
          </div>
          <div className="flex items-center gap-2">
            <RemoveEmployeePrompt employee={employee} />
            <button
              type="button"
              onClick={cancel}
              disabled={isSaving}
              className={cn(SECONDARY_BUTTON, "ml-auto")}
            >
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className={PRIMARY_BUTTON}>
              {isSaving ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default Employee
