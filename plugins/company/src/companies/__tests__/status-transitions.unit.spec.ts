import { isAllowedStatusChange, isApproval } from "../status-transitions"

describe("company status changes", () => {
  it.each([
    ["pending", "active"],
    ["active", "suspended"],
    ["suspended", "active"],
    ["active", "active"],
  ] as const)("allows %s to %s", (from, to) => {
    expect(isAllowedStatusChange(from, to)).toBe(true)
  })

  it.each([
    ["active", "pending"],
    ["suspended", "pending"],
    ["pending", "suspended"],
  ] as const)("rejects %s to %s", (from, to) => {
    expect(isAllowedStatusChange(from, to)).toBe(false)
  })

  it("treats only pending to active as an approval", () => {
    expect(isApproval("pending", "active")).toBe(true)
    expect(isApproval("suspended", "active")).toBe(false)
  })
})
