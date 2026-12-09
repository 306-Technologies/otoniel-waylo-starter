import {
  authenticate,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  CreateCompanyAddressSchema,
  ListCompanyAddressesQuerySchema,
  UpdateCompanyAddressSchema,
} from "../schemas/addresses"
import {
  AdminCreateCompanySchema,
  AdminListCompaniesQuerySchema,
  AdminUpdateCompanySchema,
  StoreCreateCompanySchema,
  StoreUpdateCompanySchema,
} from "../schemas/companies"
import {
  AdminCreateEmployeeSchema,
  ListEmployeesQuerySchema,
  UpdateEmployeeSchema,
} from "../schemas/employees"
import { SetCompanyCreditSchema } from "../schemas/credit"
import { ListCompanyOrdersQuerySchema } from "../schemas/orders"
import { AdminCreateCompanyDraftOrderSchema } from "../schemas/draft-orders"
import {
  AdminCreateSalesRepAssignmentSchema,
  ListSalesRepsQuerySchema,
} from "../schemas/sales-reps"
import {
  GetSpendingQuerySchema,
  SetSpendingLimitSchema,
} from "../schemas/spending"
import { allowCartCompanyFields } from "./middlewares/allow-cart-company-fields"
import { buyerIdentityJwksHandler } from "./middlewares/buyer-identity-jwks"
import { loadCompanyMembership } from "./middlewares/load-company-membership"
import { requireCompanyPermission } from "./middlewares/require-company-permission"
import { adminCompanyFields } from "./projections/company"
import { companyAddressFields } from "./projections/company-address"
import { companyOrderFields } from "./projections/company-order"
import { employeeFields } from "./projections/employee"
import { salesRepAssignmentOrderFields } from "./projections/sales-rep-assignment"

// Every /store/companies/me route acts on the signed-in customer's own
// company, so each needs a customer session and the loaded membership.
export default defineMiddlewares({
  routes: [
    // Store cart routes only return allow-listed fields; this adds the
    // company's id and name so checkout can show who the order is for.
    {
      matcher: "/store/carts*",
      middlewares: [allowCartCompanyFields],
    },
    // Admin routes are authenticated by Medusa for every /admin path.
    {
      matcher: "/admin/companies",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(AdminListCompaniesQuerySchema, {
          defaults: adminCompanyFields,
          allowed: adminCompanyFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/companies",
      method: "POST",
      middlewares: [validateAndTransformBody(AdminCreateCompanySchema)],
    },
    {
      matcher: "/admin/companies/:id",
      method: "POST",
      middlewares: [validateAndTransformBody(AdminUpdateCompanySchema)],
    },
    {
      matcher: "/admin/companies/:id/addresses",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListCompanyAddressesQuerySchema, {
          defaults: companyAddressFields,
          allowed: companyAddressFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/companies/:id/addresses",
      method: "POST",
      middlewares: [validateAndTransformBody(CreateCompanyAddressSchema)],
    },
    {
      matcher: "/admin/companies/:id/employees",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListEmployeesQuerySchema, {
          defaults: employeeFields,
          allowed: employeeFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/companies/:id/employees",
      method: "POST",
      middlewares: [validateAndTransformBody(AdminCreateEmployeeSchema)],
    },
    {
      matcher: "/admin/companies/:id/employees/:employee_id",
      method: "POST",
      middlewares: [validateAndTransformBody(UpdateEmployeeSchema)],
    },
    {
      matcher: "/admin/companies/:id/employees/:employee_id/spending",
      method: "GET",
      middlewares: [validateAndTransformQuery(GetSpendingQuerySchema, {})],
    },
    {
      matcher: "/admin/companies/:id/credit",
      method: "POST",
      middlewares: [validateAndTransformBody(SetCompanyCreditSchema)],
    },
    {
      matcher: "/admin/companies/:id/employees/:employee_id/spending-limits",
      method: "POST",
      middlewares: [validateAndTransformBody(SetSpendingLimitSchema)],
    },
    {
      matcher: "/admin/companies/:id/addresses/:address_id",
      method: "POST",
      middlewares: [validateAndTransformBody(UpdateCompanyAddressSchema)],
    },
    {
      matcher: "/admin/companies/:id/sales-reps",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListSalesRepsQuerySchema, {
          defaults: salesRepAssignmentOrderFields,
          allowed: salesRepAssignmentOrderFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/admin/companies/:id/sales-reps",
      method: "POST",
      middlewares: [
        validateAndTransformBody(AdminCreateSalesRepAssignmentSchema),
      ],
    },
    {
      matcher: "/admin/companies/:id/draft-orders",
      method: "POST",
      middlewares: [
        validateAndTransformBody(AdminCreateCompanyDraftOrderSchema),
      ],
    },
    {
      matcher: "/admin/sales-reps/me/companies",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(ListSalesRepsQuerySchema, {
          defaults: salesRepAssignmentOrderFields,
          allowed: salesRepAssignmentOrderFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/companies/me",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        loadCompanyMembership,
      ],
    },
    {
      matcher: "/store/companies/me/*",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        loadCompanyMembership,
      ],
    },
    // Registered after the /store/companies/me entries, which authenticate
    // and load the membership these checks read.
    {
      matcher: "/store/companies/me/employees",
      method: "GET",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_employees",
          requireActiveCompany: false,
        }),
        validateAndTransformQuery(ListEmployeesQuerySchema, {
          defaults: employeeFields,
          allowed: employeeFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/companies/me/employees/:id",
      method: "POST",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_employees",
          requireActiveCompany: true,
        }),
        validateAndTransformBody(UpdateEmployeeSchema),
      ],
    },
    {
      matcher: "/store/companies/me/employees/:id",
      method: "DELETE",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_employees",
          requireActiveCompany: true,
        }),
      ],
    },
    {
      matcher: "/store/companies/me/employees/:id/spending-limits",
      method: "POST",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_employees",
          requireActiveCompany: true,
        }),
        validateAndTransformBody(SetSpendingLimitSchema),
      ],
    },
    {
      matcher: "/store/companies/me/employees/:id/spending-limits/:currency_code",
      method: "DELETE",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_employees",
          requireActiveCompany: true,
        }),
      ],
    },
    {
      matcher: "/store/companies/me/orders",
      method: "GET",
      middlewares: [
        requireCompanyPermission({
          permission: "view_company_orders",
          requireActiveCompany: false,
        }),
        validateAndTransformQuery(ListCompanyOrdersQuerySchema, {
          defaults: companyOrderFields,
          allowed: companyOrderFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/companies/me/credit",
      method: "GET",
      middlewares: [
        requireCompanyPermission({
          permission: "any",
          requireActiveCompany: false,
        }),
      ],
    },
    {
      matcher: "/store/companies/me/spending",
      method: "GET",
      middlewares: [
        requireCompanyPermission({
          permission: "any",
          requireActiveCompany: false,
        }),
        validateAndTransformQuery(GetSpendingQuerySchema, {}),
      ],
    },
    {
      matcher: "/store/companies/me",
      method: "POST",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_company",
          requireActiveCompany: true,
        }),
        validateAndTransformBody(StoreUpdateCompanySchema),
      ],
    },
    {
      matcher: "/store/companies/me/addresses",
      method: "GET",
      middlewares: [
        requireCompanyPermission({
          permission: "any",
          requireActiveCompany: false,
        }),
        validateAndTransformQuery(ListCompanyAddressesQuerySchema, {
          defaults: companyAddressFields,
          allowed: companyAddressFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/companies/me/addresses",
      method: "POST",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_company",
          requireActiveCompany: true,
        }),
        validateAndTransformBody(CreateCompanyAddressSchema),
      ],
    },
    {
      matcher: "/store/companies/me/addresses/:id",
      method: "POST",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_company",
          requireActiveCompany: true,
        }),
        validateAndTransformBody(UpdateCompanyAddressSchema),
      ],
    },
    {
      matcher: "/store/companies/me/addresses/:id",
      method: "DELETE",
      middlewares: [
        requireCompanyPermission({
          permission: "manage_company",
          requireActiveCompany: true,
        }),
      ],
    },
    {
      matcher: "/store/buyer-identity/token",
      method: "POST",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        loadCompanyMembership,
      ],
    },
    {
      matcher: "/.well-known/jwks.json",
      method: "GET",
      middlewares: [buyerIdentityJwksHandler],
    },
    // Signup takes a registration token too, so unregistered identities pass.
    {
      matcher: "/store/companies",
      method: "POST",
      middlewares: [
        authenticate("customer", ["session", "bearer"], {
          allowUnregistered: true,
        }),
        validateAndTransformBody(StoreCreateCompanySchema),
      ],
    },
  ],
})
