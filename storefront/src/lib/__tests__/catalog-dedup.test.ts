import assert from "node:assert/strict";
import { after, test } from "node:test";
import { categoriesApi, productsApi } from "../api";
import { incrementSessionEpoch } from "../auth";

const originalFetch = globalThis.fetch;
after(() => {
  globalThis.fetch = originalFetch;
});

test("shares concurrent identical catalog and category requests only within the same session", async () => {
  const replies: Array<(res: Response) => void> = [];
  globalThis.fetch = (() =>
    new Promise<Response>((resolve) => {
      replies.push(resolve);
    })) as typeof fetch;

  const firstProducts = productsApi.list({ limit: 40 });
  assert.equal(productsApi.list({ limit: 40 }), firstProducts);
  assert.notEqual(productsApi.list({ limit: 20 }), firstProducts);
  assert.equal(replies.length, 2);

  const firstCategories = categoriesApi.list(true);
  assert.equal(categoriesApi.list(true), firstCategories);
  assert.equal(replies.length, 3);

  incrementSessionEpoch();
  const nextSessionProducts = productsApi.list({ limit: 40 });
  assert.notEqual(nextSessionProducts, firstProducts);
  assert.equal(replies.length, 4);

  const emptyProductPage = {
    success: true,
    message: "ok",
    data: { items: [], total: 0, page: 1, limit: 40, total_pages: 1 },
  };
  replies[0](new Response(JSON.stringify(emptyProductPage)));
  replies[1](new Response(JSON.stringify(emptyProductPage)));
  replies[2](new Response(JSON.stringify({ success: true, message: "ok", data: [] })));
  replies[3](new Response("{}", { status: 500 }));

  await firstProducts;
  await firstCategories;
  await assert.rejects(nextSessionProducts);

  // Subsequent call after settlement issues a fresh network request
  const freshRetry = productsApi.list({ limit: 40 });
  assert.equal(replies.length, 5);
  replies[4](new Response(JSON.stringify(emptyProductPage)));
  await freshRetry;
});
