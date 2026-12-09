import type {
  CompanyPermission,
  ConfigurableCompanyRole,
} from "@waylo-commerce/types";

export const CONFIGURABLE_ROLES: {
  value: ConfigurableCompanyRole;
  label: string;
}[] = [
  { value: "admin", label: "Admin" },
  { value: "buyer", label: "Buyer" },
  { value: "viewer", label: "Viewer" },
];

export const PERMISSIONS: { value: CompanyPermission; label: string }[] = [
  { value: "shop", label: "Place orders" },
  { value: "manage_company", label: "Manage company" },
  { value: "manage_employees", label: "Manage employees" },
  { value: "manage_billing", label: "Manage billing" },
  { value: "approve", label: "Approve orders" },
  { value: "view_company_orders", label: "View company orders" },
  { value: "view_company_quotes", label: "View company quotes" },
];

export const permissionLabel = (permission: CompanyPermission) =>
  PERMISSIONS.find((p) => p.value === permission)?.label ?? permission;
