import { invoiceStatus } from "../invoice-status"

const now = new Date("2026-12-01T12:00:00.000Z")
const placed = { status: "pending", payment_status: "authorized" }
const terms = (due_at: string, settled_at: string | null = null) => ({
  due_at,
  settled_at,
})

describe("invoiceStatus", () => {
  it("counts the days left until the due date", () => {
    expect(invoiceStatus(placed, terms("2026-12-15T12:00:00.000Z"), now)).toEqual({
      label: "Unpaid",
      color: "orange",
      detail: "Due in 14 days",
    })
    expect(invoiceStatus(placed, terms("2026-12-01T18:00:00.000Z"), now).detail).toBe("Due in 1 day")
  })

  it("marks an unpaid order past its due date overdue", () => {
    expect(invoiceStatus(placed, terms("2026-11-28T12:00:00.000Z"), now)).toEqual({
      label: "Overdue",
      color: "red",
      detail: "Was due 3 days ago",
    })
  })

  it("is paid once captured or settled", () => {
    expect(invoiceStatus({ ...placed, payment_status: "captured" }, terms("2026-11-01T00:00:00.000Z"), now).label).toBe(
      "Paid",
    )
    expect(invoiceStatus(placed, terms("2026-11-01T00:00:00.000Z", "2026-11-20T00:00:00.000Z"), now).label).toBe("Paid")
  })

  it("shows a partial capture and orders without net terms", () => {
    expect(invoiceStatus({ ...placed, payment_status: "partially_captured" }, null, now)).toEqual({
      label: "Partly paid",
      color: "orange",
      detail: null,
    })
  })

  it("shows a canceled order as canceled", () => {
    expect(invoiceStatus({ ...placed, status: "canceled" }, null, now).label).toBe("Canceled")
  })
})
