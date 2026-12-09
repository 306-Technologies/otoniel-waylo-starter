import { compileFilters } from "../filters"
import { planIndex } from "../schema"
import { productIndex } from "./fixtures"

const plan = planIndex(productIndex())

describe("compileFilters", () => {
  it("compiles values, lists and operators to filter_by", () => {
    expect(
      compileFilters(
        {
          q: "shirt",
          status: "published",
          category: ["Shirts", "Pants"],
          min_price_eur: { $gte: 10, $lt: 50 },
          on_sale_eur: true,
          handle: { $prefix: "med" },
        },
        plan,
      ),
    ).toBe(
      "status:=`published` && category:=[`Shirts`, `Pants`] && min_price_eur:>=10 && min_price_eur:<50 && on_sale_eur:=true && handle:=`med`*",
    )
  })

  it("groups $or branches and flattens $and", () => {
    expect(
      compileFilters(
        {
          $and: [{ status: "published" }, { $or: [{ category: "Shirts" }, { handle: "a", on_sale_eur: false }] }],
        },
        plan,
      ),
    ).toBe("status:=`published` && (category:=`Shirts` || (handle:=`a` && on_sale_eur:=false))")
  })

  it("treats an $or with an empty branch as no filter", () => {
    expect(compileFilters({ $or: [{ category: "Shirts" }, {}] }, plan)).toBeUndefined()
  })

  it("turns dates into epoch milliseconds", () => {
    expect(compileFilters({ created_at: { $gt: "2026-01-01T00:00:00.000Z" } }, plan)).toBe(
      `created_at:>${Date.parse("2026-01-01T00:00:00.000Z")}`,
    )
  })

  it("compiles $contains to one condition per value and skips an empty $nin", () => {
    expect(compileFilters({ category: { $contains: ["a", "b"], $nin: [] } }, plan)).toBe(
      "category:=`a` && category:=`b`",
    )
  })

  it("refuses a backtick, which filter_by can't escape", () => {
    expect(() => compileFilters({ category: "a` || status:=draft" }, plan)).toThrow(/backtick/)
  })

  it("refuses fields that aren't filterable and operators Typesense can't express", () => {
    expect(() => compileFilters({ title: "x" }, plan)).toThrow(/not filterable/)
    expect(() => compileFilters({ handle: { $like: "x" } }, plan)).toThrow(/not supported/)
    expect(() => compileFilters({ handle: { $exists: true } }, plan)).toThrow(/not supported/)
    expect(() => compileFilters({ $not: { handle: "x" } }, plan)).toThrow(/not supported/)
    expect(() => compileFilters({ category: { $gt: 1 } }, plan)).toThrow(/single number/)
    expect(() => compileFilters({ category: { $in: [] } }, plan)).toThrow(/at least one/)
  })
})
