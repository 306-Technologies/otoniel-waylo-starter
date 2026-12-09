import "@tanstack/react-start/server-only"

import {
  deleteCookie,
  getCookie,
  setCookie,
} from "@tanstack/react-start/server"

export const getAuthHeaders = async (): Promise<
  { authorization: string } | {}
> => {
  try {
    const token = getCookie("_medusa_jwt")

    if (token) {
      return { authorization: `Bearer ${token}` }
    }

    return {}
  } catch (error) {
    return {}
  }
}

export const setAuthToken = async (token: string) => {
  setCookie("_medusa_jwt", token, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  })
}

export const removeAuthToken = async () => {
  deleteCookie("_medusa_jwt", { path: "/" })
}

export const getCartId = async () => {
  return getCookie("_medusa_cart_id")
}

export const setCartId = async (cartId: string) => {
  setCookie("_medusa_cart_id", cartId, {
    maxAge: 60 * 60 * 24 * 7,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  })
}

export const removeCartId = async () => {
  deleteCookie("_medusa_cart_id", { path: "/" })
}
