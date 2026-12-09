import { checkEmployeeChange, type EmployeeChangeCheck } from "../owner-rules"

const merchant = { kind: "merchant" } as const
const owner = { kind: "employee", employee_id: "emp_owner", role: "owner" } as const
const admin = { kind: "employee", employee_id: "emp_admin", role: "admin" } as const

const buyerTarget = { id: "emp_buyer", role: "buyer", status: "active" } as const
const ownerTarget = { id: "emp_owner_2", role: "owner", status: "active" } as const

const check = (overrides: Partial<EmployeeChangeCheck>) =>
  checkEmployeeChange({
    actor: admin,
    target: buyerTarget,
    change: { kind: "role", role: "viewer" },
    active_owner_count: 2,
    ...overrides,
  })

describe("checkEmployeeChange", () => {
  it("lets an admin change a buyer's role or remove them", () => {
    expect(check({})).toBeNull()
    expect(check({ change: { kind: "remove" } })).toBeNull()
  })

  it("stops callers changing or removing themselves", () => {
    const self = { ...buyerTarget, id: admin.employee_id, role: "admin" } as const

    expect(check({ target: self })).toBe("self_modification")
    expect(check({ target: self, change: { kind: "remove" } })).toBe(
      "self_modification"
    )
  })

  it.each([
    ["promoting to owner", buyerTarget, { kind: "role", role: "owner" }],
    ["demoting an owner", ownerTarget, { kind: "role", role: "admin" }],
    ["removing an owner", ownerTarget, { kind: "remove" }],
  ] as const)("needs an owner for %s", (_case, target, change) => {
    expect(check({ actor: admin, target, change })).toBe("owner_required")
    expect(check({ actor: owner, target, change })).toBeNull()
    expect(check({ actor: merchant, target, change })).toBeNull()
  })

  it.each([
    ["an owner", owner],
    ["the merchant", merchant],
  ] as const)("stops %s removing or demoting the last owner", (_case, actor) => {
    const last = { actor, target: ownerTarget, active_owner_count: 1 }

    expect(check({ ...last, change: { kind: "remove" } })).toBe("last_owner")
    expect(check({ ...last, change: { kind: "role", role: "admin" } })).toBe(
      "last_owner"
    )
    expect(check({ ...last, change: { kind: "role", role: "owner" } })).toBeNull()
  })

  it("lets a removed owner's row change without counting it", () => {
    expect(
      check({
        actor: merchant,
        target: { ...ownerTarget, status: "removed" },
        change: { kind: "role", role: "buyer" },
        active_owner_count: 0,
      })
    ).toBeNull()
  })

  it("applies the self and owner rules to spending limits, never last owner", () => {
    const change = { kind: "spending_limit" } as const
    const self = { ...buyerTarget, id: admin.employee_id, role: "admin" } as const

    expect(check({ change })).toBeNull()
    expect(check({ change, target: self })).toBe("self_modification")
    expect(check({ change, target: ownerTarget })).toBe("owner_required")
    expect(
      check({ change, actor: owner, target: ownerTarget, active_owner_count: 1 })
    ).toBeNull()
    expect(
      check({ change, actor: merchant, target: ownerTarget, active_owner_count: 1 })
    ).toBeNull()
  })
})
