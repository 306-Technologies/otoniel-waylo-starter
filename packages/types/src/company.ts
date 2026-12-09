import type { components as AdminComponents } from "./generated/admin-api";
import type { components as StoreComponents } from "./generated/store-api";

/**
 * Company types generated from docs/specs/openapi, which is the source of
 * truth. Change the spec, then run `pnpm specs:generate`.
 */
type Schemas = AdminComponents["schemas"];

export type ConfigurableCompanyRole = Schemas["ConfigurableCompanyRole"];

export type CompanyPermission = Schemas["CompanyPermission"];

export type CompanyRolePermissions = Schemas["CompanyRolePermissions"];

export type CompanyRole = Schemas["CompanyRole"];

export type CompanyStatus = Schemas["CompanyStatus"];

export type CompanyAddressType = Schemas["CompanyAddressType"];

export type EmployeeStatus = Schemas["EmployeeStatus"];

export type CompanyErrorCode = Schemas["CompanyErrorCode"];

export type CompanySettingsOverride = NonNullable<
  Schemas["CompanySettingsOverride"]
>;

export type CompanyCreditStatus = Schemas["CompanyCreditStatus"];

export type CompanyCredit = Schemas["CompanyCredit"];

export type SpendingPeriod = Schemas["SpendingPeriod"];

export type OverLimitAction = Schemas["OverLimitAction"];

export type SpendingLimit = Schemas["SpendingLimit"];

export type EmployeeSpending = StoreComponents["schemas"]["EmployeeSpending"];

export type CompanyMembership = StoreComponents["schemas"]["CompanyMembership"];
