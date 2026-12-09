import { describe, expect, it } from "vitest"

import type { CompanyOrder } from "@/types"
import {
  countByStatus,
  filterOrders,
  ordersToCsv,
  thisMonthSummary,
} from "../order-filters"

const order = (overrides: Partial<CompanyOrder>): CompanyOrder => ({
  id: "order_1",
  display_id: 1,
  status: "pending",
  fulfillment_status: "not_fulfilled",
  payment_status: "authorized",
  currency_code: "eur",
  total: 100,
  item_count: 2,
  po_number: null,
  placed_by: { id: "cus_1", email: "a@example.test", first_name: "Ann", last_name: "Lee" },
  items: [],
  created_at: "2026-11-26T12:00:00.000Z",
  ...overrides,
})

const now = new Date("2026-11-30T12:00:00.000Z")
const all = { query: "", placedBy: null, period: "all" } as const

describe("filterOrders", () => {
  it("finds an order by number, PO number or SKU", () => {
    const orders = [
      order({ id: "a", display_id: 12 }),
      order({ id: "b", po_number: "PO-2026-0418" }),
      order({
        id: "c",
        items: [
          {
            id: "li",
            title: "Hoodie",
            thumbnail: null,
            quantity: 1,
            product_id: "p",
            variant_id: "v",
            sku: "HOOD-BLK-XL",
          },
        ],
      }),
    ]
    const ids = (query: string) =>
      filterOrders(orders, { ...all, query }, now).map(({ id }) => id)

    expect(ids("#12")).toEqual(["a"])
    expect(ids("0418")).toEqual(["b"])
    expect(ids("hood-blk")).toEqual(["c"])
  })

  it("keeps orders by the chosen buyer within the period", () => {
    const orders = [
      order({ id: "recent" }),
      order({ id: "old", created_at: "2026-06-01T00:00:00.000Z" }),
      order({ id: "other", placed_by: null }),
    ]

    expect(
      filterOrders(orders, { ...all, placedBy: "cus_1", period: "90d" }, now).map(
        ({ id }) => id
      )
    ).toEqual(["recent"])
  })
})

describe("countByStatus", () => {
  it("buckets orders the way the badge does", () => {
    expect(
      countByStatus([
        order({}),
        order({ fulfillment_status: "partially_shipped" }),
        order({ fulfillment_status: "delivered" }),
        order({ status: "canceled", fulfillment_status: "delivered" }),
      ])
    ).toEqual({ processing: 1, shipped: 1, delivered: 1, canceled: 1 })
  })
})

describe("thisMonthSummary", () => {
  const money = (amount: number, currency: string) => `${currency} ${amount}`

  it("sums this month's orders that weren't canceled", () => {
    expect(
      thisMonthSummary(
        [
          order({ total: 100, item_count: 2 }),
          order({ total: 50, item_count: 1 }),
          order({ status: "canceled", total: 999 }),
          order({ created_at: "2026-10-01T00:00:00.000Z" }),
        ],
        money,
        now
      )
    ).toBe("2 orders this month · eur 150 · 3 items")
  })

  it("says so when there are none", () => {
    expect(thisMonthSummary([], money, now)).toBe("No orders this month")
  })
})

describe("ordersToCsv", () => {
  it("quotes commas and defuses formulas", () => {
    const csv = ordersToCsv([
      order({ po_number: "=HYPERLINK(1)", placed_by: null }),
      order({ po_number: "A, B" }),
    ])
    const [, first, second] = csv.split("\r\n")

    expect(first).toContain("'=HYPERLINK(1)")
    expect(first).toContain("Former employee")
    expect(second).toContain('"A, B"')
  })
})
