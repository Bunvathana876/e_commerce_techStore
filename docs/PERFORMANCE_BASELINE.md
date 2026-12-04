# Performance baseline — 2026-12-04

## Conditions

- Local Next.js development servers on ports 3000 and 3001; local reload-mode Uvicorn on port 8000.
- Backend configuration reports a nonlocal database, `AUTO_INIT_DB=true`, and `SEED_DEMO_DATA=true`. No database URL or credentials were recorded.
- HTTP timings used `curl` on localhost. Three sequential warm samples were taken per backend route. These are end-to-end local-server timings against that database, not production p95 measurements.

## Before optimization

| Request | HTTP | Warm samples (seconds) | Response size |
| --- | ---: | --- | ---: |
| `/health` | 200 | 0.0024, 0.0021, 0.0020 | 20 B |
| `/readyz` (database ping) | 200 | 0.942, 0.823, 1.019 | 41 B |
| `/api/products?limit=40` | 200 | 1.729, 1.680, 2.884 | 20,568 B |
| `/api/categories?active_only=true` | 200 | 1.044, 1.160, 0.998 | 1,778 B |
| `/api/products?search=phone` | 200 | 1.315, 1.472, 1.076 | 4,511 B |
| `/api/products/1` | 200 | 0.901, 0.875, 1.116 | 837 B |
| `/api/cart` without session | 401 | 0.002 | 44 B |

The first observed catalog request took 3.163 seconds, but the backend process was already running. This is **not** a controlled process or hosting cold-start measurement. The current catalog query test establishes two SELECTs for a populated page: a count and a page read. With a roughly one-second database ping, this is a plausible cause of much of the catalog delay; it is not proof of the SQL execution time itself.

HTML response probes (development mode): storefront `/` 0.067 seconds, `/shop` 0.120 seconds, `/product/1` 0.628 seconds; management `/admin/dashboard` 0.263 seconds. These measure HTML delivery, not data completion, LCP, INP, or CLS. The homepage fetches products and categories in parallel only after client hydration. The management dashboard fetches stats, products, and orders in parallel after hydration.

On-disk Next.js static chunk directories were 1.4 MB for storefront and 1.9 MB for management. These are directory sizes, **not** compressed browser transfer totals or route-specific bundle sizes. The storefront public assets include a logo over 500 KB; eight files in `backend/uploads/products/` also exceed 500 KB. No generated uploads were changed.

## Reproduce

From the repository root, with the same services and database running:

```bash
rtk proxy curl --silent --show-error --max-time 12 -o /dev/null -w 'status=%{http_code} total=%{time_total} ttfb=%{time_starttransfer} bytes=%{size_download}\n' 'http://localhost:8000/api/products?limit=40'
```

Repeat the command sequentially for warm samples. Use the same command with `/readyz`, `/api/categories?active_only=true`, `/api/products?search=phone`, and `/api/products/1`. The test `backend/tests/test_read_query_performance.py::test_product_page_uses_two_queries` records the initial SELECT count in an isolated SQLite fixture.

## Not measured

The browser access host was unavailable, so network waterfalls, duplicate browser requests, route-specific transferred JavaScript, LCP, INP, and CLS were not measured. No controlled production cold start, representative PostgreSQL execution plan, or authenticated cart/checkout timing was available. Flutter had macOS and Chrome targets but no connected Android or iOS device, so profile-mode mobile startup was not measured. These gaps must not be treated as passed performance goals.

## After the catalog query change

The populated product page now uses one SELECT in the isolated query-count test. The fallback for an empty page still runs a count query to preserve `total` and `total_pages`.

After Uvicorn reloaded, six consecutive warm `/api/products?limit=40` samples were 1.681, 1.917, 1.609, 1.436, 1.330, and 1.439 seconds (median about 1.52 seconds). The three initial warm samples above had a median of 1.729 seconds. This small, non-controlled sample suggests an improvement but does not establish a production p95 or isolate the query change from network variance. The response size remained 20,568 B. A post-change `/readyz` probe remained near one second (0.931 and 1.011 seconds), so database distance remains a material limit.
