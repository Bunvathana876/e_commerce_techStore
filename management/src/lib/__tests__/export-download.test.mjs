import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildExportQuery,
  extractDownloadFilename,
} from "../export-download.ts";

describe("management export download utilities", () => {
  it("builds clean query strings and skips empty or 'all' values", () => {
    assert.equal(
      buildExportQuery({
        format: "csv",
        status: "All",
        search: "  laptop  ",
        category_id: 3,
        empty: "",
        unset: undefined,
      }),
      "?format=csv&search=laptop&category_id=3"
    );
    assert.equal(buildExportQuery({ status: "all", search: "   " }), "");
  });

  it("extracts safe filenames from Content-Disposition headers and strips path traversal", () => {
    assert.equal(
      extractDownloadFilename(
        'attachment; filename="orders-export-20261227.csv"',
        "fallback.csv"
      ),
      "orders-export-20261227.csv"
    );
    assert.equal(
      extractDownloadFilename(
        'attachment; filename="../secret/orders.csv"',
        "fallback.csv"
      ),
      "..secretorders.csv"
    );
    assert.equal(extractDownloadFilename(null, "fallback.csv"), "fallback.csv");
  });
});
