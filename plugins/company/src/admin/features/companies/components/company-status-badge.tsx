import { StatusBadge } from "@medusajs/ui"
import type { CompanyStatus } from "../types"

const STATUS: Record<CompanyStatus, { label: string; color: "green" | "orange" | "red" }> = {
  active: { label: "Active", color: "green" },
  pending: { label: "Pending approval", color: "orange" },
  suspended: { label: "Suspended", color: "red" },
}

export const CompanyStatusBadge = ({ status }: { status: CompanyStatus }) => (
  <StatusBadge color={STATUS[status].color}>{STATUS[status].label}</StatusBadge>
)
