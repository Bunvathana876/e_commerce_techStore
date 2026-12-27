import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { summarizeAnalyticsPeriod } from "../analytics-utils.ts";

function buildSellerOrdersQuery(params) {
  const query = new URLSearchParams();
  if (params.page) query.append("page", String(params.page));
  if (params.limit) query.append("limit", String(params.limit));
  if (params.status && params.status !== "all") query.append("status", params.status);
  if (params.search && params.search.trim()) query.append("search", params.search.trim());
  const qs = query.toString();
  return `/seller/orders${qs ? `?${qs}` : ""}`;
}

function validateStoreSettingsDraft(draft) {
  if (!draft.store_name || !draft.store_name.trim()) {
    throw new Error("Store name is required.");
  }
  if (!draft.enable_card_payment && !draft.enable_cod_payment) {
    throw new Error("At least one payment method must remain enabled.");
  }
  if (draft.free_shipping_min < 0 || draft.standard_shipping_fee < 0 || draft.express_shipping_fee < 0) {
    throw new Error("Shipping amounts must be non-negative.");
  }
  return true;
}

describe("Seller Orders Query & Store Settings Validation", () => {
  it("serializes seller order query filters cleanly", () => {
    assert.equal(buildSellerOrdersQuery({ page: 1, limit: 10, status: "all", search: "" }), "/seller/orders?page=1&limit=10");
    assert.equal(
      buildSellerOrdersQuery({ page: 2, limit: 10, status: "shipped", search: "  #104 " }),
      "/seller/orders?page=2&limit=10&status=shipped&search=%23104"
    );
  });

  it("enforces at least one enabled payment method and valid shipping thresholds", () => {
    assert.throws(
      () =>
        validateStoreSettingsDraft({
          store_name: "Blue Panda",
          enable_card_payment: false,
          enable_cod_payment: false,
          free_shipping_min: 100,
          standard_shipping_fee: 2,
          express_shipping_fee: 12,
        }),
      /At least one payment method/
    );

    assert.equal(
      validateStoreSettingsDraft({
        store_name: "Blue Panda",
        enable_card_payment: true,
        enable_cod_payment: true,
        free_shipping_min: 100,
        standard_shipping_fee: 2,
        express_shipping_fee: 12,
      }),
      true
    );
  });
});

describe("Analytics Date Filtering & Top Product Summary", () => {
  const now = new Date("2026-11-23T12:00:00Z").getTime();
  const sampleOrders = [
    {
      id: 1,
      status: "delivered",
      total: 120,
      created_at: "2026-11-21T10:00:00Z",
      items: [{ product_id: 10, product_name: "USB-C Hub", quantity: 2, subtotal: 120 }],
    },
    {
      id: 2,
      status: "cancelled",
      total: 500,
      created_at: "2026-11-22T10:00:00Z",
      items: [{ product_id: 11, product_name: "Cancelled Monitor", quantity: 1, subtotal: 500 }],
    },
    {
      id: 3,
      status: "processing",
      total: 80,
      created_at: "2026-11-01T10:00:00Z",
      items: [{ product_id: 10, product_name: "USB-C Hub", quantity: 1, subtotal: 80 }],
    },
  ];

  it("scopes KPIs to selected window and excludes cancelled orders from revenue", () => {
    const sevenDays = summarizeAnalyticsPeriod(sampleOrders, "7days", now);
    assert.equal(sevenDays.totalOrders, 2);
    assert.equal(sevenDays.cancelledCount, 1);
    assert.equal(sevenDays.grossRevenue, 120);
    assert.equal(sevenDays.avgOrderValue, 120);
    assert.equal(sevenDays.topProducts.length, 1);
    assert.equal(sevenDays.topProducts[0].productName, "USB-C Hub");
    assert.equal(sevenDays.topProducts[0].unitsSold, 2);

    const thirtyDays = summarizeAnalyticsPeriod(sampleOrders, "30days", now);
    assert.equal(thirtyDays.totalOrders, 3);
    assert.equal(thirtyDays.grossRevenue, 200);
    assert.equal(thirtyDays.avgOrderValue, 100);
    assert.equal(thirtyDays.topProducts[0].unitsSold, 3);
  });
});

describe("Seller Order Isolation Contract (sellerApi)", () => {
  it("consumes isolated seller order payloads without customer PII or whole-order totals", async () => {
    const originalFetch = globalThis.fetch;
    const mockStorage = new Map([
      ["mgmt_accessToken", "header.eyJleHAiOjQxMDI0NDQ4MDB9.sig"],
      ["mgmt_isLoggedIn", "true"],
    ]);
    const prevWindow = globalThis.window;
    const prevLocalStorage = globalThis.localStorage;
    const seenCalls = [];

    globalThis.localStorage = {
      getItem: (k) => (mockStorage.has(k) ? mockStorage.get(k) : null),
      setItem: (k, v) => mockStorage.set(k, String(v)),
      removeItem: (k) => mockStorage.delete(k),
    };
    globalThis.window = {
      localStorage: globalThis.localStorage,
      location: { pathname: "/seller/orders", href: "http://localhost:3001/seller/orders" },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    };

    const isolatedSellerOrder = {
      id: 42,
      user: { name: "Buyer Display" },
      status: "processing",
      payment_method: "Cash on Delivery",
      payment_status: "pending",
      shipping_address: "Street 240, Phnom Penh",
      created_at: "2026-12-03T06:00:00Z",
      updated_at: "2026-12-03T06:05:00Z",
      items: [
        {
          id: 7,
          order_id: 42,
          product_id: 1,
          product_name: "Store A Keyboard",
          price: "20.00",
          quantity: 1,
          subtotal: "20.00",
          created_at: "2026-12-03T06:00:00Z",
        },
      ],
      seller_items: [
        {
          id: 7,
          order_id: 42,
          product_id: 1,
          product_name: "Store A Keyboard",
          price: "20.00",
          quantity: 1,
          subtotal: "20.00",
          created_at: "2026-12-03T06:00:00Z",
        },
      ],
      seller_subtotal: "20.00",
      can_update_status: false,
      shipment: null,
    };

    globalThis.fetch = async (url, init = {}) => {
      seenCalls.push({ url: String(url), method: init.method || "GET" });
      if (String(url).includes("/seller/orders")) {
        return new Response(
          JSON.stringify({
            success: true,
            message: "ok",
            data: {
              items: [isolatedSellerOrder],
              total: 1,
              page: 1,
              limit: 10,
              total_pages: 1,
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          message: "ok",
          data: { ...isolatedSellerOrder, can_update_status: true },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    try {
      const { sellerApi } = await import("../api.ts");
      const listRes = await sellerApi.getOrders({ page: 1, limit: 10, status: "all" });
      const row = listRes.data.items[0];
      assert.equal(row.user?.name, "Buyer Display");
      assert.equal("user_id" in row, false);
      assert.equal("total" in row, false);
      assert.equal("subtotal" in row, false);
      assert.equal("email" in (row.user || {}), false);
      assert.equal(row.seller_items.length, 1);
      assert.equal(row.seller_subtotal, "20.00");

      const statusRes = await sellerApi.updateOrderStatus(42, { status: "shipped" });
      assert.equal(statusRes.data.seller_subtotal, "20.00");
      assert.equal("total" in statusRes.data, false);
      assert.equal(seenCalls.at(-1)?.method, "PUT");
      assert.match(seenCalls.at(-1)?.url || "", /\/orders\/42\/status$/);
    } finally {
      globalThis.fetch = originalFetch;
      globalThis.window = prevWindow;
      globalThis.localStorage = prevLocalStorage;
    }
  });
});
