import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  filterAdminCommands,
  parseOrderIdFromQuery,
} from "../admin-commands.ts";

describe("admin command palette helpers", () => {
  it("parses order IDs from plain digits, hash prefix, or ORD prefix", () => {
    assert.equal(parseOrderIdFromQuery("42"), 42);
    assert.equal(parseOrderIdFromQuery("#42"), 42);
    assert.equal(parseOrderIdFromQuery("#ORD-108"), 108);
    assert.equal(parseOrderIdFromQuery("ord-7"), 7);
    assert.equal(parseOrderIdFromQuery("0"), null);
    assert.equal(parseOrderIdFromQuery("laptop"), null);
  });

  it("filters commands across labels, descriptions, and keywords", () => {
    const exportsRes = filterAdminCommands("export csv");
    assert.ok(exportsRes.length >= 4);
    assert.ok(exportsRes.some((item) => item.id === "export-orders-csv"));

    const posRes = filterAdminCommands("cashier");
    assert.equal(posRes.length, 1);
    assert.equal(posRes[0].href, "/admin/pos");
  });
});
