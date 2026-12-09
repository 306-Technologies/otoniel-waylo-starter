import { netTermsDueAt } from "../due-date"
import {
  evaluateNetTerms,
  isSettled,
  summarizeNetTerms,
  type NetTermsOrderRow,
} from "../net-terms-balance"

const now = new Date("2026-11-23T12:00:00.000Z")
const credit = { credit_limit: 1000, currency_code: "usd" }

const order = (
  overrides: Partial<NetTermsOrderRow> & { order_id: string }
): NetTermsOrderRow => ({
  display_id: 1,
  status: "pending",
  currency_code: "usd",
  total: 100,
  pending_difference: 100,
  placed_at: new Date("2026-11-20T12:00:00.000Z"),
  due_at: new Date("2026-12-20T12:00:00.000Z"),
  ...overrides,
})

describe("netTermsDueAt", () => {
  it("adds the terms in days to the order date", () => {
    expect(
      netTermsDueAt(new Date("2026-10-01T09:00:00.000Z"), 30).toISOString()
    ).toBe("2026-10-31T09:00:00.000Z")
    expect(
      netTermsDueAt(new Date("2026-10-01T09:00:00.000Z"), 0).toISOString()
    ).toBe("2026-10-01T09:00:00.000Z")
  })
})

describe("summarizeNetTerms", () => {
  it("owes each order's total until it is captured", () => {
    const balance = summarizeNetTerms(
      credit,
      [order({ order_id: "a", total: 300, pending_difference: 300 })],
      now
    )

    expect(balance).toMatchObject({
      open_balance: 300,
      credit_left: 700,
      overdue: false,
    })
    expect(balance.invoices).toHaveLength(1)
  })

  it("lowers the balance by a partial capture and drops paid orders", () => {
    const balance = summarizeNetTerms(
      credit,
      [
        order({ order_id: "partial", total: 300, pending_difference: 120 }),
        order({ order_id: "paid", total: 200, pending_difference: 0 }),
      ],
      now
    )

    expect(balance.open_balance).toBe(120)
    expect(balance.invoices.map((invoice) => invoice.order_id)).toEqual([
      "partial",
    ])
  })

  it("ignores canceled orders and counts only the limit's currency", () => {
    const balance = summarizeNetTerms(
      credit,
      [
        order({ order_id: "canceled", status: "canceled" }),
        order({ order_id: "eur", currency_code: "eur", pending_difference: 50 }),
        order({ order_id: "usd", pending_difference: 40.5 }),
      ],
      now
    )

    expect(balance.open_balance).toBe(40.5)
    expect(balance.invoices.map((invoice) => invoice.order_id)).toEqual([
      "eur",
      "usd",
    ])
  })

  it("marks an unpaid order past its due date overdue, oldest first", () => {
    const balance = summarizeNetTerms(
      credit,
      [
        order({ order_id: "later" }),
        order({
          order_id: "late",
          due_at: new Date("2026-11-01T00:00:00.000Z"),
        }),
        order({
          order_id: "late-but-paid",
          due_at: new Date("2026-10-01T00:00:00.000Z"),
          pending_difference: 0,
        }),
      ],
      now
    )

    expect(balance.overdue).toBe(true)
    expect(
      balance.invoices.map(({ order_id, overdue }) => [order_id, overdue])
    ).toEqual([
      ["late", true],
      ["later", false],
    ])
  })

  it("never shows less than nothing left", () => {
    const balance = summarizeNetTerms(
      { credit_limit: 100, currency_code: "usd" },
      [order({ order_id: "a", pending_difference: 250 })],
      now
    )

    expect(balance.credit_left).toBe(0)
  })

  it("has no credit left to report without a limit", () => {
    expect(
      summarizeNetTerms({ credit_limit: null, currency_code: "usd" }, [], now)
        .credit_left
    ).toBeNull()
  })
})

describe("evaluateNetTerms", () => {
  const balance = (open: number, overdue = false) => ({
    ...summarizeNetTerms(credit, [], now),
    open_balance: open,
    overdue,
  })

  it("allows an order up to the limit", () => {
    expect(evaluateNetTerms(balance(900), { total: 100, currency_code: "USD" }))
      .toBeNull()
  })

  it("refuses an order that would go over the limit", () => {
    expect(
      evaluateNetTerms(balance(900), { total: 100.01, currency_code: "usd" })
    ).toBe("credit_limit_exceeded")
  })

  it("refuses while an order is overdue, before the limit", () => {
    expect(
      evaluateNetTerms(balance(0, true), { total: 1, currency_code: "usd" })
    ).toBe("net_terms_overdue")
  })

  it("refuses without a limit or in another currency", () => {
    const noLimit = summarizeNetTerms(
      { credit_limit: null, currency_code: null },
      [],
      now
    )

    expect(evaluateNetTerms(noLimit, { total: 1, currency_code: "usd" })).toBe(
      "credit_limit_exceeded"
    )
    expect(
      evaluateNetTerms(balance(0), { total: 1, currency_code: "eur" })
    ).toBe("credit_limit_exceeded")
  })
})

describe("isSettled", () => {
  it("settles an order with nothing left to pay, or canceled", () => {
    expect(isSettled({ status: "pending", pending_difference: 0 })).toBe(true)
    expect(isSettled({ status: "pending", pending_difference: -5 })).toBe(true)
    expect(isSettled({ status: "canceled", pending_difference: 10 })).toBe(true)
    expect(isSettled({ status: "pending", pending_difference: 0.01 })).toBe(false)
  })
})
