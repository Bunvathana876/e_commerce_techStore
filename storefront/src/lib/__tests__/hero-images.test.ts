import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiProduct } from "../api";
import { canOptimizeHeroImage, selectHeroCandidates } from "../hero-images";

function product(id: number, imageUrl: string | null): ApiProduct {
  return {
    id,
    category_id: 1,
    name: `Product ${id}`,
    price: 25,
    stock: 5,
    rating: 0,
    is_active: true,
    image_url: imageUrl,
  };
}

test("hero renders candidates without preloading other images and advances past failures", () => {
  const products = [
    product(1, null),
    product(2, "/uploads/first.png"),
    product(3, "/uploads/second.png"),
    { ...product(4, "/uploads/inactive.png"), is_active: false },
  ];
  assert.deepEqual(selectHeroCandidates(products).map((item) => item.id), [2, 3]);
  assert.deepEqual(selectHeroCandidates(products, new Set([2])).map((item) => item.id), [3]);
});

test("hero optimizes only configured remote images", () => {
  assert.equal(canOptimizeHeroImage("https://resource.logitech.com/content/dam/logitech/photo.png"), true);
  assert.equal(canOptimizeHeroImage("https://other.example/photo.png"), false);
});
