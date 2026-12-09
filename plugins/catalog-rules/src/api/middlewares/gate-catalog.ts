import type {
  AuthenticatedMedusaRequest,
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import {
  cartAccess,
  catalogAccess,
  isApprovedBuyer,
  isOrderingOff,
  mentionsIndexedPrice,
  withoutPrices,
} from "../../catalog-access/access"

function isAuthenticated(req: MedusaRequest): req is AuthenticatedMedusaRequest {
  return "auth_context" in req && Boolean(req.auth_context)
}

async function isSignedIn(req: MedusaRequest): Promise<boolean> {
  if (!isAuthenticated(req) || req.auth_context.actor_type !== "customer" || !req.auth_context.actor_id) {
    return false
  }
  return isApprovedBuyer(await getCompanyMembership(req.scope, req.auth_context.actor_id))
}

function signInRequired(): MedusaError {
  return new MedusaError(MedusaError.Types.UNAUTHORIZED, "Sign in to view the catalog")
}

// Medusa keeps custom codes on 403, so the storefront can tell this apart.
function orderingOff(): MedusaError {
  return new MedusaError(MedusaError.Types.FORBIDDEN, "Ordering is turned off for this store", "catalog_only")
}

// Serialised first, so a class instance can't carry a price past the walk.
function hidePrices(res: MedusaResponse): void {
  const json = res.json.bind(res)
  res.json = (body: unknown) => json(body === undefined ? body : withoutPrices(JSON.parse(JSON.stringify(body))))
}

// The global store auth has already read the customer session. Membership is
// only looked up when the catalog is gated.
export async function gateCatalog(req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const settings = await getB2BSettings(req.scope)
    const visibility = settings["catalog.visibility"]
    const access = catalogAccess(visibility, visibility !== "public" && (await isSignedIn(req)))
    if (access === "sign_in") {
      throw signInRequired()
    }
    if (access === "no_prices") {
      if (mentionsIndexedPrice(req.body)) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "Prices can't be searched without signing in")
      }
      hidePrices(res)
    }
    next()
  } catch (error) {
    next(error)
  }
}

export async function gateCart(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const settings = await getB2BSettings(req.scope)
    if (isOrderingOff(settings["catalog.mode"])) {
      throw orderingOff()
    }
    const visibility = settings["catalog.visibility"]
    if (cartAccess(visibility, visibility !== "public" && (await isSignedIn(req))) === "sign_in") {
      throw signInRequired()
    }
    next()
  } catch (error) {
    next(error)
  }
}

export async function refuseWhenCatalogOnly(req: MedusaRequest, _res: MedusaResponse, next: MedusaNextFunction) {
  try {
    const settings = await getB2BSettings(req.scope)
    if (isOrderingOff(settings["catalog.mode"])) {
      throw orderingOff()
    }
    next()
  } catch (error) {
    next(error)
  }
}
