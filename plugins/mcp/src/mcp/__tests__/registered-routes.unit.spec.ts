import express from "express"
import { isRegistered, registeredRouteKeys } from "../registered-routes"

describe("registeredRouteKeys", () => {
  it("reads routes from the Express stack and matches them to operations", () => {
    const app = express()
    app.get("/admin/companies/:id", (_req, res) => res.end())
    app.post("/admin/companies", (_req, res) => res.end())
    app.use("/admin", (_req, _res, next) => next())

    const keys = registeredRouteKeys(app)
    expect(isRegistered(keys, { method: "GET", path: "/admin/companies/{id}" })).toBe(true)
    expect(isRegistered(keys, { method: "POST", path: "/admin/companies" })).toBe(true)
    expect(isRegistered(keys, { method: "DELETE", path: "/admin/companies/{id}" })).toBe(false)
    expect(isRegistered(keys, { method: "GET", path: "/store/b2b-settings" })).toBe(false)
  })

  it("leaves nothing out when it can't read the stack", () => {
    const keys = registeredRouteKeys({})
    expect(isRegistered(keys, { method: "GET", path: "/store/b2b-settings" })).toBe(true)
  })
})
