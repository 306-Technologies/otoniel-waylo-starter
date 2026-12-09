import {
  authenticate,
  defineMiddlewares,
  validateAndTransformBody,
  validateAndTransformQuery,
} from "@medusajs/framework/http"
import {
  AdminListQuotesQuerySchema,
  CreateQuoteMessageSchema,
  CreateQuoteSchema,
  ListQuotesQuerySchema,
  QuoteActionSchema,
} from "../schemas/quotes"
import { guardQuoteOrder } from "./middlewares/guard-quote-orders"
import { loadQuoteMembership } from "./middlewares/load-quote-membership"
import { refuseQuotedCart } from "./middlewares/refuse-quoted-cart"
import { requireQuotePermission } from "./middlewares/require-quote-permission"
import { adminQuoteFields, storeQuoteListFields } from "./projections/quote"

const anyEmployee = requireQuotePermission({
  permission: "any",
  requireActiveCompany: false,
})
const buyer = requireQuotePermission({
  permission: "shop",
  requireActiveCompany: true,
})
const always = guardQuoteOrder({ refuse: "always", orderIdFrom: "params" })
const whileMerchantEdits = guardQuoteOrder({
  refuse: "unless_pending_merchant",
  orderIdFrom: "params",
})

export default defineMiddlewares({
  routes: [
    // Every store quote route: a customer session, quotes switched on, and
    // the caller's company membership.
    {
      matcher: "/store/quotes*",
      middlewares: [
        authenticate("customer", ["session", "bearer"]),
        loadQuoteMembership,
      ],
    },
    {
      matcher: "/store/quotes",
      method: "GET",
      middlewares: [
        anyEmployee,
        validateAndTransformQuery(ListQuotesQuerySchema, {
          defaults: storeQuoteListFields,
          allowed: storeQuoteListFields,
          isList: true,
        }),
      ],
    },
    {
      matcher: "/store/quotes",
      method: "POST",
      middlewares: [buyer, validateAndTransformBody(CreateQuoteSchema)],
    },
    {
      matcher: "/store/quotes/:id",
      method: "GET",
      middlewares: [anyEmployee],
    },
    {
      matcher: "/store/quotes/:id/preview",
      method: "GET",
      middlewares: [anyEmployee],
    },
    ...["accept", "reject", "request-changes"].map((action) => ({
      matcher: `/store/quotes/:id/${action}`,
      method: "POST" as const,
      middlewares: [buyer, validateAndTransformBody(QuoteActionSchema)],
    })),
    {
      matcher: "/store/quotes/:id/messages",
      method: "POST",
      middlewares: [buyer, validateAndTransformBody(CreateQuoteMessageSchema)],
    },
    {
      matcher: "/store/carts/:id/complete",
      method: "POST",
      middlewares: [refuseQuotedCart],
    },
    // Admin routes are authenticated by Medusa for every /admin path.
    {
      matcher: "/admin/quotes",
      method: "GET",
      middlewares: [
        validateAndTransformQuery(AdminListQuotesQuerySchema, {
          defaults: adminQuoteFields,
          allowed: adminQuoteFields,
          isList: true,
        }),
      ],
    },
    ...["send", "reject"].map((action) => ({
      matcher: `/admin/quotes/:id/${action}`,
      method: "POST" as const,
      middlewares: [validateAndTransformBody(QuoteActionSchema)],
    })),
    {
      matcher: "/admin/quotes/:id/messages",
      method: "POST",
      middlewares: [validateAndTransformBody(CreateQuoteMessageSchema)],
    },
    // Native routes on a quote's draft order (ADR 0006).
    {
      matcher: "/admin/order-edits",
      method: "POST",
      middlewares: [
        guardQuoteOrder({ refuse: "always", orderIdFrom: "body" }),
      ],
    },
    { matcher: "/admin/order-edits/:id", method: "DELETE", middlewares: [always] },
    {
      matcher: "/admin/order-edits/:id/confirm",
      method: "POST",
      middlewares: [always],
    },
    {
      matcher: "/admin/order-edits/:id/request",
      method: "POST",
      middlewares: [whileMerchantEdits],
    },
    ...["items", "shipping-method"].flatMap((path) => [
      {
        matcher: `/admin/order-edits/:id/${path}*`,
        method: ["POST", "DELETE"] as ("POST" | "DELETE")[],
        middlewares: [whileMerchantEdits],
      },
    ]),
    {
      matcher: "/admin/draft-orders/:id",
      method: ["POST", "DELETE"],
      middlewares: [always],
    },
    // Address changes feed the tax recompute on acceptance.
    {
      matcher: "/admin/orders/:id",
      method: "POST",
      middlewares: [whileMerchantEdits],
    },
    // Cancel, transfer, credit lines, and the rest would change or end the
    // order under an open quote.
    {
      matcher: "/admin/orders/:id/*",
      method: ["POST", "DELETE"],
      middlewares: [always],
    },
    {
      matcher: "/admin/order-changes/:id",
      method: "POST",
      middlewares: [
        guardQuoteOrder({ refuse: "always", orderIdFrom: "order_change" }),
      ],
    },
    {
      matcher: "/admin/draft-orders/:id/convert-to-order",
      method: "POST",
      middlewares: [always],
    },
    {
      matcher: "/admin/draft-orders/:id/edit*",
      method: ["POST", "DELETE"],
      middlewares: [always],
    },
  ],
})
