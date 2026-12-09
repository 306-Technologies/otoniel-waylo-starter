import {
  MAX_GROUP_NAME_SUFFIX,
  customerGroupNameCandidates,
  pickCustomerGroupName,
} from "../customer-group-name"

describe("pickCustomerGroupName", () => {
  it("uses the company name when it is free", () => {
    expect(pickCustomerGroupName("Northwind", new Set())).toBe("Northwind")
  })

  it("adds the first free suffix", () => {
    const taken = new Set(["Northwind", "Northwind (2)"])

    expect(pickCustomerGroupName("Northwind", taken)).toBe("Northwind (3)")
  })

  it("returns null when every candidate is taken", () => {
    const taken = new Set(customerGroupNameCandidates("Northwind"))

    expect(taken.size).toBe(MAX_GROUP_NAME_SUFFIX)
    expect(pickCustomerGroupName("Northwind", taken)).toBeNull()
  })
})
