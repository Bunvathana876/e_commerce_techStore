import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { ApiProduct } from "../api";
import {
  getCompareHighlights,
  MAX_COMPARE_PRODUCTS,
  toggleCompareProduct,
} from "../product-compare";

function makeProduct(overrides: Partial<ApiProduct> & { id: number }): ApiProduct {
  return {
    name: `Product ${overrides.id}`,
    description: "Specs",
    price: 100,
    discount_price: null,
    stock: 10,
    rating: 4.0,
    is_active: true,
    category_id: 1,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("storefront product comparison helpers", () => {
  it("adds, removes, and enforces max 4 comparison items", () => {
    let list: ApiProduct[] = [];
    for (let id = 1; id <= MAX_COMPARE_PRODUCTS; id++) {
      const res = toggleCompareProduct(list, makeProduct({ id }));
      assert.equal(res.status, "added");
      list = res.next;
    }
    assert.equal(list.length, 4);

    // 5th distinct item hits limit
    const overLimit = toggleCompareProduct(list, makeProduct({ id: 5 }));
    assert.equal(overLimit.status, "limit_reached");
    assert.equal(overLimit.next.length, 4);

    // Toggling an existing item removes it
    const removed = toggleCompareProduct(list, makeProduct({ id: 2 }));
    assert.equal(removed.status, "removed");
    assert.deepEqual(
      removed.next.map((p) => p.id),
      [1, 3, 4]
    );
  });

  it("identifies lowest price, top rated, and highest discount across compared items", () => {
    const p1 = makeProduct({ id: 1, price: 200, discount_price: 160, rating: 4.2 }); // 20% off, $160
    const p2 = makeProduct({ id: 2, price: 150, discount_price: null, rating: 4.9 }); // $150, top rated
    const p3 = makeProduct({ id: 3, price: 300, discount_price: 210, rating: 3.8 }); // 30% off

    const highlights = getCompareHighlights([p1, p2, p3]);
    assert.equal(highlights.lowestPriceId, 2);
    assert.equal(highlights.highestRatedId, 2);
    assert.equal(highlights.bestDiscountId, 3);

    // Single product returns no comparative badges
    assert.deepEqual(getCompareHighlights([p1]), {
      lowestPriceId: null,
      highestRatedId: null,
      bestDiscountId: null,
    });
  });
});
