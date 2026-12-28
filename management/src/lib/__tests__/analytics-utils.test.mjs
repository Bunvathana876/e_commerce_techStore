import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { summarizeAnalyticsPeriod } from "../analytics-utils.ts";

describe("analytics period summary & daily series", () => {
  it("groups non-cancelled orders into sorted daily revenue points and excludes cancelled orders", () => {
    const now = Date.parse("2026-12-27T12:00:00Z");
    const orders = [
      {
        id: 1,
        user_id: 2,
        status: "delivered",
        subtotal: 100,
        shipping_fee: 0,
        total: 100,
        payment_method: "Cash on Delivery",
        payment_status: "paid",
        shipping_address: "Addr",
        created_at: "2026-12-25T10:00:00Z",
        updated_at: "2026-12-25T10:00:00Z",
        items: [{ id: 1, order_id: 1, product_id: 1, product_name: "Laptop", price: 100, quantity: 1, subtotal: 100 }],
      },
      {
        id: 2,
        user_id: 2,
        status: "processing",
        subtotal: 50,
        shipping_fee: 0,
        total: 50,
        payment_method: "Card",
        payment_status: "paid",
        shipping_address: "Addr",
        created_at: "2026-12-25T15:00:00Z",
        updated_at: "2026-12-25T15:00:00Z",
        items: [{ id: 2, order_id: 2, product_id: 2, product_name: "Mouse", price: 50, quantity: 1, subtotal: 50 }],
      },
      {
        id: 3,
        user_id: 2,
        status: "cancelled",
        subtotal: 999,
        shipping_fee: 0,
        total: 999,
        payment_method: "Card",
        payment_status: "failed",
        shipping_address: "Addr",
        created_at: "2026-12-26T10:00:00Z",
        updated_at: "2026-12-26T10:00:00Z",
        items: [],
      },
    ];

    const summary = summarizeAnalyticsPeriod(orders, "7days", now);
    assert.equal(summary.totalOrders, 3);
    assert.equal(summary.cancelledCount, 1);
    assert.equal(summary.grossRevenue, 150);
    assert.deepEqual(summary.dailySeries, [
      { date: "2026-12-25", label: "12-25", revenue: 150, orders: 2 },
    ]);
  });
});
