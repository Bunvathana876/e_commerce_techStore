import test from "node:test";
import assert from "node:assert/strict";
import { sumPaidRevenue } from "../analytics-utils.ts";

test("paid revenue excludes unpaid, cancelled, and invalid order totals", () => {
  const orders = [
    { total: "120.50", payment_status: "paid", status: "delivered" },
    { total: 40, payment_status: "pending", status: "processing" },
    { total: 80, payment_status: "paid", status: "cancelled" },
    { total: "invalid", payment_status: "paid", status: "shipped" },
  ];

  assert.equal(sumPaidRevenue(orders), 120.5);
});
