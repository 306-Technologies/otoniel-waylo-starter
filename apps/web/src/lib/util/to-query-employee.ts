import { QueryEmployee, StoreEmployee } from "@/types"

/** Adds the B2B Starter's `is_admin` field, which the components read. */
export const toQueryEmployee = (employee: StoreEmployee): QueryEmployee => ({
  ...employee,
  is_admin: employee.role === "owner" || employee.role === "admin",
})
