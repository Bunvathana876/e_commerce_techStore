import assert from "node:assert/strict";
import { after, it } from "node:test";
import { statsApi } from "../api.ts";
import { incrementSessionEpoch } from "../auth.ts";

const originalFetch = globalThis.fetch;
after(() => { globalThis.fetch = originalFetch; });

it("shares only concurrent overview requests from the same session", async () => {
  const replies = [];
  globalThis.fetch = () => new Promise((resolve) => { replies.push(resolve); });

  const first = statsApi.getOverview();
  assert.equal(statsApi.getOverview(), first);
  assert.equal(replies.length, 1);

  incrementSessionEpoch();
  const nextSession = statsApi.getOverview();
  assert.notEqual(nextSession, first);
  assert.equal(replies.length, 2);

  const ok = new Response(JSON.stringify({ success: true, data: { total_orders: 3 } }));
  replies[0](ok);
  replies[1](new Response(JSON.stringify({ success: true, data: { total_orders: 4 } })));
  assert.equal((await first).data.total_orders, 3);
  assert.equal((await nextSession).data.total_orders, 4);

  const refresh = statsApi.getOverview();
  assert.equal(replies.length, 3);
  replies[2](new Response("{}", { status: 500 }));
  await assert.rejects(refresh);

  const retry = statsApi.getOverview();
  assert.equal(replies.length, 4);
  replies[3](new Response(JSON.stringify({ success: true, data: { total_orders: 5 } })));
  assert.equal((await retry).data.total_orders, 5);
});
