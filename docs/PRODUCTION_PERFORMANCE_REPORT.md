# Blue Panda production performance audit — 2026-12-04

## December 10 release verification

The follow-up performance pull requests were merged to `main` after their preview checks passed: [#2](https://github.com/Bunvathana876/e_commerce_techStore/pull/2) as `6a98809`, [#3](https://github.com/Bunvathana876/e_commerce_techStore/pull/3) as `e76e7ab`, [#4](https://github.com/Bunvathana876/e_commerce_techStore/pull/4) as `ed65d17`, and [#5](https://github.com/Bunvathana876/e_commerce_techStore/pull/5) as `2fdd7f2`. Both Vercel production build statuses passed on the final `2fdd7f2` commit. No unrelated local changes were included. Release-status statements in the December 4 audit below are historical; this addendum records current status.

Render deployed `6a98809` as `dep-dcd89tnb9u1s739ab36g`. Its startup log now shows one Uvicorn process and no WatchFiles reloader. Entrypoint-to-FastAPI readiness during that deployment was 24.27 s versus 30.39 s in the earlier idle wake, but deployment and idle-wake conditions differ, so this is not a controlled speed comparison. Five warm `/health` requests after deployment took 0.765, 1.119, 0.913, 2.082, and 1.678 s; there is no warm-latency improvement claim. A new idle-wake request after this release has not been measured.

After #2 reached Vercel production, three 390 px cold-cache storefront traces transferred 1.116, 1.112, and 1.112 MB; none requested the raw 3.53 MB Logitech image. The earlier live release transferred 4.66–4.67 MB, including that raw image; post-release image responses totaled about 0.77 MB. The three live LCP values were 3.456, 2.572, and 2.200 s (median 2.572 s); CLS was 0.012 in each. The small, unthrottled LCP samples do not prove an LCP improvement or the 2.5 s goal. One trace after #3 showed both catalog requests returning 200 and real products visible at 3.177 s; categories finished first in that run, so the controlled delayed-category result below remains the evidence for #3's gain.

The management public entry page returned 200 after #4, and the management Vercel build passed on `ed65d17`. Its authenticated dashboard was not profiled in production; the controlled before/after result below remains local evidence. The Flutter pagination change is merged to source, with 215 tests and analyzer passing before release; no mobile store distribution or signed-in device benchmark was performed. No database schema, index, cache, payment, or hosting-plan change was made.

**Release-readiness verdict:** The image transfer reduction and single-process Render startup are verified live. Homepage, management, and mobile behavior passed focused local checks, but their production performance is only partly verified. A comparable post-release Render idle-wake probe, authenticated management session, signed-in mobile product-loading trace, representative PostgreSQL plans, and Cambodia-region or throttled browser runs remain. Revert an affected merge commit through a reviewed PR if a regression appears, then verify the resulting deployed SHA before repeating the matching trace.

Current phase status: 1 Repository audit **COMPLETE**; 2 Production measurement **PARTIAL**; 3 Render backend **PARTIAL**; 4 PostgreSQL and regions **PARTIAL**; 5 Storefront **PARTIAL**; 6 Vercel caching **PARTIAL**; 7 Images **COMPLETE** for the measured source; 8 JavaScript **PARTIAL**; 9 Management **PARTIAL**; 10 Configuration and cost **COMPLETE** as an assessment; 11 Targets **PARTIAL**; 12 Regression testing **PARTIAL**; 13 GitHub delivery **COMPLETE**; 14 Preview and release **PARTIAL**; 15 Final report **PARTIAL** until the remaining post-release evidence is captured. Flutter from the user brief is **PARTIAL** because pagination was improved but signed-in startup was not measured.

## Executive summary

The first performance pull request was merged outside this session as commit `2e93327`, and the live storefront, management, and backend now run it. The storefront mobile layout shift fell from 0.169 in two pre-release traces to 0.012 in three post-release traces. The management logo transfer fell from about 2.61 MB to 74 KB. Production still downloads a 3.53 MB Logitech source; a local production-build comparison found that optimizing its category tile reduced total transfer from 4.67 MB to 1.14 MB. That fix is in draft PR #2, not yet live. Backend catalog request median fell from 1.16 s (n=3) to 0.87 s (n=5) from this client. A fully timed Render Free idle-wake `/health` request took 44.209 s; five warm requests had a 0.267 s median. Hosting idle wake is a separate, larger source of first-visit delay. These are small, unthrottled samples, not field performance guarantees.

## Architecture and deployment

| Component | Verified production placement | Deployment |
| --- | --- | --- |
| Storefront | Vercel, function region `iad1` (US East), project root `storefront/` | Production deployment `dpl_EpyoPu1bgVwNBribFjZiFaXxDWKY`, commit `2e93327` |
| Management | Vercel, function region `iad1` (US East), project root `management/` | Production deployment `dpl_6bH9W3QC1PV1wCzYxVZUZzqTd7Zb`, commit `2e93327` |
| Backend | Render Free, Oregon, Docker root `backend/`, one instance, auto-deploy from `main` | Live deploy `dep-dc9524qvcj2c73cmn6ag`, commit `2e93327` |
| Database | Supabase pooler in Sydney (`ap-southeast-2`) | Provider, region, and pooler endpoint type were derived from the Render startup log without recording the database hostname or connection string. |

Vercel's public response used its Hong Kong edge in one probe, while its server functions are in US East. Render in Oregon also reaches the Supabase pooler in Sydney for database work. This distance is a likely latency contributor, but its share of request time has not been isolated from SQL execution. The backend has no configured health-check path in Render. Render supplied no usable HTTP latency metric for the inspected wake interval; its CPU and memory metrics reported roughly 115–116 MB after startup with low CPU use. No database credential or complete connection string was recorded.

The backend is a Render Free web service. On December 4, the last logged request before one idle period was at 06:18:34 UTC; Render shut the instance down at 06:33:33, 899 seconds later. It started again at 06:54:12 without a new deploy, and FastAPI reported startup complete at 06:54:39. Two catalog/category requests that overlapped the wake took 17.26 and 17.06 seconds end to end; five subsequent catalog requests had a 0.99-second median and 1.29-second maximum. Those 17-second requests began after wake-up had already been triggered. A later isolated first request after another idle shutdown took 44.209 seconds, compared with 0.267-second median for five warm health requests. [Render Free documentation](https://render.com/docs/free).

The live container starts Uvicorn with `--reload`. During the December 4 idle wake, it began database verification at 06:54:12, reported connection success at 06:54:19, started the WatchFiles reloader at 06:54:22, and completed application startup at 06:54:39. The Docker entrypoint has been changed on this branch to use reload only when `ENVIRONMENT=development`; its effect on live startup is pending release. A recent Render app-log query returned no error-level entries, but that limited query does not prove error-free operation.

## Verified bottlenecks

- The pre-release hero image and management logo accounted for most first-visit image transfer. The current live product and category cards still request the original Logitech image alongside the optimized hero image.
- Mobile hero content arriving after the product API response caused a measured layout shift; the reserved hero height reduced the measured shift after release.
- The live homepage renders product data only after client hydration and its public API calls; a slow catalog response therefore delays real products.
- The live backend still starts a file watcher that production does not need; its removal is pending review. The prior catalog implementation used two SELECTs for populated pages and the released version uses one.
- Render and Supabase are in Oregon and Sydney respectively. This is a plausible network cost, though an execution plan and server-side RTT trace are still needed to quantify it.

## Reproducible baseline

Measurements were taken from the user's Mac through its current network egress on December 4, 2026. Egress location and network capacity were not verified. Browser runs used headless Chrome, desktop 1440 px or mobile viewport 390 px, with no CPU or network throttling. `cold` means an empty Chrome browser cache, **not** a sleeping backend. The script `scripts/measure-production.mjs` records Chrome network events and paint/layout observers. Browser numbers are small samples and are not field Core Web Vitals or representative Cambodia mobile measurements.

| Live URL, direct `curl` | Total seconds, 3 sequential samples | Median | p95 / max (nearest-rank, n=3) |
| --- | --- | ---: | ---: |
| Storefront `/` | 2.415, 1.489, 0.646 | 1.489 | 2.415 |
| Management `/` | 0.359, 1.137, 0.434 | 0.434 | 1.137 |
| Backend `/health` | 1.157, 0.294, 0.416 | 0.416 | 1.157 |
| Backend `/api/products?limit=40` | 1.410, 1.071, 1.158 | 1.158 | 1.410 |
| Backend `/api/categories?active_only=true` | 0.833, 1.008, 0.731 | 0.833 | 1.008 |

The catalog response was 20,568 B; categories were 1,778 B. These timings include DNS, TLS, network, service, and database time and do not isolate SQL execution. The local query-count and latency baseline is in [PERFORMANCE_BASELINE.md](PERFORMANCE_BASELINE.md).

A separate set of three sequential production `curl` requests captured network phases. The table shows medians in milliseconds; TCP and TLS are incremental stage durations, and post-TLS TTFB includes edge, service, and database work. No connection reuse or DNS cache state was controlled.

| URL | DNS | TCP | TLS | Post-TLS to first byte | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Storefront `/` | 3 | 63 | 72 | 347 | 532 |
| Management `/` | 3 | 72 | 69 | 333 | 456 |
| Backend `/health` | 3 | 14 | 21 | 246 | 288 |

| Live browser trace | FCP | LCP | CLS | Requests | Encoded transfer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Storefront desktop, cold, n=1 | 1.912 s | 3.484 s | 0.008 | 56 | 4.69 MB |
| Storefront desktop, warm, n=1 | 0.140 s | 1.388 s | 0.008 | 55 | ~7 KB retransfer |
| Storefront mobile viewport, cold, run 1 | 0.532 s | 2.316 s | 0.169 | 38 | 4.65 MB |
| Storefront mobile viewport, cold, run 2 | 0.364 s | 2.684 s | 0.169 | 38 | 4.65 MB |
| Management desktop, cold, n=1 | 1.020 s | 1.584 s | 0 | 25 | 2.83 MB |
| Management mobile viewport, cold, n=1 | 0.284 s | 0.684 s | 0 | 24 | 2.83 MB |

Two storefront mobile samples have median LCP 2.50 s and nearest-rank p95/max 2.68 s. The sample is too small for a meaningful population p95. Browser disk cache was reused only for the explicitly warm run. The initial browser trace did not include a user interaction; Lighthouse score and TBT were not measured. DNS/TCP/TLS phases were not individually recorded in the browser trace.

A later read-only interaction probe opened the live storefront Search dialog in five warm-cache, 390 × 900 headless Chrome runs after the page settled. `scripts/measure-production.mjs` now accepts a fourth argument, `search`, and asserts that live products were visible and the dialog opened. Chrome Event Timing reported maximum event durations of 16, below its 16 ms reporting threshold, 16, 16, and 16 ms (median at most 16 ms, maximum 16 ms). A separate exploratory set clicked as soon as products appeared and recorded 24, 16, 16, below 16, and 16 ms; that earlier-click maximum is retained rather than discarded. Both sets used one synthetic interaction on an unthrottled desktop host with a mobile viewport. They do not establish field INP, performance on a Cambodian phone, or responsiveness across checkout and management interactions.

Post-release traces used the same browser script, machine, viewports, and cold-cache setting. The mobile LCP results were 4.988, 2.164, and 2.048 s (median 2.164 s); each had CLS 0.012 and 4.66–4.67 MB transfer. The first run is a genuine slow outlier, retained in the result. The mobile homepage still transferred the original Logitech image at 3.53 MB, while the hero's Next image response transferred 17 KB. One post-release desktop storefront run had FCP 0.380 s, LCP 2.272 s, CLS 0.009, 56 requests, and 4.70 MB transfer. One management desktop run had FCP 2.596 s, LCP 4.160 s, CLS 0, 25 requests, and 0.294 MB transfer. The management logo request was 74,460 B. Management LCP was slower in this single after sample; only its transfer saving is established.

Five sequential post-release `curl` requests to `/api/products?limit=40` took 0.841, 0.904, 0.868, 0.839, and 1.193 s (median 0.868 s, maximum 1.193 s). Five category requests took 0.882, 0.721, 0.871, 0.893, and 0.812 s (median 0.871 s). Five health requests took 0.283, 0.261, 0.707, 0.281, and 0.262 s (median 0.281 s). Different sample sizes and uncontrolled network conditions limit before/after attribution. The common catalog request still misses the 500 ms p95 goal from this client.

During the observed idle wake at 06:54 UTC, two concurrent public requests took 17.260 and 17.057 s. Five catalog requests after startup took 0.865, 0.834, 1.292, 0.994, and 1.079 s (median 0.994 s; nearest-rank p95/maximum 1.292 s). The last pre-idle request, 899-second shutdown interval, and fresh startup log distinguish this from a cold browser cache. Render recorded no new deployment between 05:36 and the wake. The 27.9-second interval from entrypoint log start to FastAPI startup completion is application/container startup, while Render queue time before that log is unknown.

A separate single-request probe captured the full idle wake on December 4. Render logged shutdown at 07:14:18 UTC and no subsequent app request before the probe. One read-only `/health` request returned 200 in 44.209 s, with DNS 0.067 s, TCP connection established at 0.073 s, TLS at 0.086 s, and first byte at 44.208 s. Five immediately following `/health` requests returned 200 in 0.264, 0.275, 0.286, 0.267, and 0.263 s (median 0.267 s; nearest-rank p95/maximum 0.286 s). Render logged entrypoint start at 07:35:46.736, database connection at 07:35:54.808, WatchFiles reloader at 07:35:58.739, FastAPI readiness at 07:36:17.129, and the first health response at 07:36:22.235. Entrypoint-to-readiness was 30.393 s; the remaining client wait includes Render queueing, routing, and network time, which cannot be separated from these logs. This one cold sample does not estimate a population p95. PR #2 removes the production reloader but has not been deployed, so its startup benefit remains unmeasured.

To repeat the idle-wake probe, first confirm an actual shutdown in Render logs, then send only one `curl` request to `/health` with `-o /dev/null -w 'status=%{http_code} dns=%{time_namelookup} connect=%{time_connect} tls=%{time_appconnect} ttfb=%{time_starttransfer} total=%{time_total}\n' --max-time 120`. Repeat the same command five times immediately for warm samples. A cold browser cache or an arbitrary wait is not proof that Render slept.

Further production read-only probes used five sequential requests per endpoint from the same Mac and network. The nearest-rank p95 equals the maximum at this sample size; timings include DNS, TLS, network, application, and database work. No order or checkout writes were sent to production.

| Endpoint | HTTP status | Median total | p95 / maximum | Response size |
| --- | ---: | ---: | ---: | ---: |
| `/api/products/28` | 200 | 0.896 s | 1.391 s | 812 B |
| `/api/products/search?q=keyboard` | 200 | 0.734 s | 1.267 s | 1,737 B |
| `/api/products?category_id=1&limit=20` | 200 | 0.734 s | 0.783 s | 4,549 B |
| `/api/categories?active_only=true` | 200 | 0.736 s | 0.842 s | 1,778 B |
| `/api/cart` without credentials | 401 | 0.293 s | 0.373 s | 44 B |
| `/api/orders` without credentials | 401 | 0.271 s | 0.286 s | 44 B |

Two additional live homepage traces recorded the first catalog request at 2.189 s and 1.003 s after navigation; its response arrived at 3.167 s and 1.845 s. Real products appeared at 3.189 s and 1.864 s. Thus the client-side request does not begin until after hydration; the catalog network/request interval adds another 0.84–0.98 s in these runs. A server-rendering trial against the same backend on local ports 3005 and 3006 yielded worse results under two samples each: current client page products visible at 0.980 and 1.264 s with FCP 0.060 and 0.080 s; uncached server-rendered page products visible at 1.784 and 1.466 s with FCP 1.860 and 1.520 s. The local browser had web security disabled solely to allow the cross-origin production API in this experiment, so these values are directional and are not production benchmarks. The server-rendered trial was not committed because it moved the API wait onto HTML and regressed first paint locally.

A separate controlled local browser run delayed only the category response by 2.5 s. The current page received products at 0.987 s but showed them at 3.297 s, after categories completed at 3.285 s. The revised page received products at 1.078 s and showed them at 1.093 s while categories completed at 3.383 s. The revised page also passed simulated category and product failure checks: unaffected content remained available, only the failed request retried, and the error/Retry UI appeared after the second failure. These tests used a production build on localhost, the same live backend, an unthrottled headless Chrome, and disabled browser web security solely for local CORS; they do not establish a production LCP result.

Network waterfall findings: the Logitech hero PNG transferred 3,536,102 B, about three quarters of mobile page transfer. A layout shift of 0.157 arose when product text expanded the hero and moved the image and following section. The management logo transferred about 2.61 MB at a rendered size of 28–36 px. One warm desktop storefront trace had 18 Fetch requests: two catalog calls and 16 Next navigation/prefetch responses, some repeated. Product and category calls were parallel; their response data appeared only after hydration. The storefront also requested `/favicon.ico`, which returned 404. These are diagnostic observations, not proof that each prefetch caused a user-visible delay.

Both live Next.js HTML responses returned `x-vercel-cache: HIT` and `cache-control: public, max-age=0, must-revalidate` in a later header probe. The public catalog API response supplied no `Cache-Control` header. Public catalog freshness and invalidation were not changed because product, price, stock, and visibility mutations would need coordinated invalidation; checkout still reads authoritative server data.

## Implemented changes and before/after evidence

| Change | Evidence | Status |
| --- | --- | --- |
| Catalog page now uses one SELECT for a populated page; empty-page total remains correct | Isolated query-count regression test. Live client median 1.158 s before (n=3), 0.868 s after (n=5); database ping and cross-region network remain substantial. | Live in `2e93327` |
| Management logo is now a 512 px transparent palette PNG at the same path | Source asset ~2.5 MB to 72 KB on disk. Live browser transfer about 2.61 MB before and 74 KB after. | Live in `2e93327` |
| Storefront hero renders eligible product without probing all candidates, falls through on image failure, reserves mobile text height, and sends the known Logitech image through Next's scoped optimizer | Live mobile CLS 0.169 before (n=2), 0.012 after (n=3); optimized hero response 17 KB. The product card still fetches the 3.53 MB original on the live release. | Live in `2e93327` |
| Product and category cards use the same scoped optimizer for the known Logitech source | A production-mode local storefront built against the public read-only catalog transferred 4.670 MB before the category-card fix and 1.140 and 1.140 MB in two cold-browser runs after it. The raw 3.536 MB Logitech request disappeared; optimized hero/category responses were about 17.5 and 7.5 KB. The first local build had already changed ProductCard, so this comparison isolates CategoryCard's remaining raw request. The shared broken-image fallback now clears the responsive source before showing the placeholder; a unit test covers it. Production transfer saving is pending release. | [Draft PR #2](https://github.com/Bunvathana876/e_commerce_techStore/pull/2); not live |
| Production Docker entrypoint starts one Uvicorn process without file watching | Render startup logs confirm the old image launches WatchFiles. Focused startup tests cover development, production, staging, and unset environments. A speed or memory benefit has not yet been measured. | Prepared in `ecfc72a`; not live |
| Homepage products render when their request completes even if categories are slow; automatic retry repeats only failed requests | Controlled 2.5 s category delay: real products visible at 3.297 s before and 1.093 s after. Normal and failure-path local checks passed. | [Draft PR #3](https://github.com/Bunvathana876/e_commerce_techStore/pull/3); not live |
| Management overview shows KPIs and catalog before a slow orders response; concurrent stats requests share one in-flight request per session | One controlled Chrome desktop run per version with mocked auth 200 ms, stats 300 ms, catalog 400 ms, and orders 3500 ms: KPIs 3.821→0.639 s, catalog 3.821→0.728 s, orders 3.821→3.833 s. Stats requests 4→1. An orders 503 left KPIs/catalog visible with a retry alert. These are local controlled timings, not production LCP. | [Draft PR #4](https://github.com/Bunvathana876/e_commerce_techStore/pull/4); not live |
| Mobile in-memory product pagination no longer waits 600 ms on home or 500 ms in categories | `ProductProvider.loadMore()` took 618 ms before and under 1 ms after in one Flutter test run each. Category latency was not benchmarked separately. Neither result measures mobile startup or frame rendering. | [Draft PR #5](https://github.com/Bunvathana876/e_commerce_techStore/pull/5); not released |

In that local 390 px comparison, 18 script responses transferred 200,229 B before and 200,266 B after; image responses fell from 4,322,895 B to 793,439–793,840 B. The transfer change came from images, not a smaller JavaScript bundle. The browser had no CPU or network throttling.

The three post-release mobile LCP results do not establish a stable improvement because one run was much slower and the sample is small. Next image optimization can add work on the first request for an uncached source. The remote pattern only enables `resource.logitech.com/content/dam/logitech/**`; other product hosts keep their existing unoptimized behavior.

No database schema, index, migration, cache policy, checkout authority, or Blue Panda production setting was changed. Public content is still fetched with its existing cache rules; checkout remains server-authoritative.

## Changed files and release status

The earlier baseline and live changes reached `main` through PR #1: `backend/app/services/product_service.py` and `backend/tests/test_read_query_performance.py` (one catalog SELECT and regression coverage); `docs/PERFORMANCE_BASELINE.md` (local baseline); `management/public/images/logo_panda_blue.png` (smaller logo); `storefront/next.config.ts`, `storefront/src/components/store/PromoHero.tsx`, `storefront/src/lib/hero-images.ts`, and `storefront/src/lib/__tests__/hero-images.test.ts` (scoped hero image optimization, layout, and tests); `scripts/measure-production.mjs` and this report (measurement and evidence). PR #2 changes `backend/docker-entrypoint.sh` and adds `backend/tests/test_docker_entrypoint.py` for production startup; updates `storefront/src/components/store/ProductCard.tsx` and `CategoryCard.tsx` for the duplicate image; updates `storefront/src/lib/store-catalog.ts` and `storefront/src/lib/__tests__/store-real-data-integration.test.ts` for broken-image fallback; and extends the measurement script and this report. PR #3 changes `storefront/src/app/(store)/page.tsx` for independent loading. PR #4 changes `management/src/app/(admin)/admin/dashboard/page.tsx`, `management/src/lib/api.ts`, and adds `management/src/lib/__tests__/stats-api.test.mjs` for progressive dashboard data and stats request sharing. PR #5 changes the home/category pagination paths and their tests under `mobile-app/`. No unrelated local files are included in the performance commits.

PR #2 needs review before production release. Its protected preview cannot be measured anonymously, so the post-release smoke check must verify image transfer, error requests, layout, and Render startup before calling the work complete. If the new card image fails, revert PR #2 on `main` and let Vercel/Render auto-deploy the revert; verify their deployed SHAs and repeat the trace. For the already merged PR #1, revert its commits through a reviewed PR if a regression is found. Do not reset the dirty working tree or overwrite unrelated changes.

## Testing and limits

Storefront after the category-card change in a clean checkout: 95 tests passed, ESLint passed, Next production build passed, and two public-catalog browser runs confirmed the raw Logitech request was gone. The dirty root branch passed 100 storefront tests, ESLint, and build after the responsive-image fallback test. The separate independent-loading branch passed its 95 available storefront tests, ESLint, production build, and controlled browser success/failure checks. Management after the logo change: 106 tests passed, ESLint passed, Next production build passed. The progressive management branch passed 100 tests, ESLint, production build, and controlled browser success/failure checks. A clean `git archive` of commit `ecfc72a` passed the full backend suite: 844 passed, 4 skipped. The dirty working tree, including unrelated user changes, first passed 854 backend tests with 2 Redis tests skipped; with a disposable local Redis test container on port 6389, the full suite passed 856 tests with no skips on December 4. The test container was stopped afterward. A focused run of 36 PostgreSQL migration and stock-concurrency tests passed against the tests' own disposable Unix-socket-only PostgreSQL cluster; this includes fresh upgrades and inventory races. The four new startup cases passed, and `sh -n backend/docker-entrypoint.sh` passed. The mobile pagination branch passed all 215 Flutter tests and analyzer. `git diff --check` passed in each performance worktree. Browser smoke checks covered anonymous storefront and management entry pages at desktop/mobile widths; authenticated production workflows were not measured. No representative PostgreSQL `EXPLAIN ANALYZE` or production interaction/INP sample is available.

## GitHub and preview verification

The first three performance commits were merged to `main` in [pull request #1](https://github.com/Bunvathana876/e_commerce_techStore/pull/1) at 05:35 UTC on December 4, outside this session. The subsequent entrypoint fix `ecfc72a`, product-card fix, and this report are in [draft pull request #2](https://github.com/Bunvathana876/e_commerce_techStore/pull/2). Only task files were committed; unrelated working-tree changes remain local. GitHub returned no Actions workflow runs for the earlier pushed commits; the local `.github/workflows/ci.yml` is untracked and deliberately excluded.

Both Vercel preview build checks passed on PR #2 (`03fcdd4`), PR #3 (`1df709d`), PR #4 (`f985591`), and PR #5 (`1c6822d`). These checks prove builds, not protected preview runtime behavior.

Both previews are behind Vercel deployment protection. Anonymous Chrome is redirected to Vercel login, so a browser paint trace of the actual preview app was **not** obtained. A Vercel CLI preview fetch succeeded, but the command unexpectedly created an automation bypass entry; it was immediately revoked and a follow-up read verified zero bypass entries. A later attempt to use Vercel's OIDC preview access created an unintended, isolated project named `blue-panda-oidc-check` with two protected deployments. No Blue Panda project setting was changed. Deletion of that project requires explicit user approval and is pending; the user was informed immediately. The merged changes are live, but the card and entrypoint fixes have not been deployed.

The backend Free instance may sleep; [Render's paid 512 MB web instance starts at $7/month](https://render.com/pricing) and does not idle spin down. This is an optional hosting decision, not a code change or purchased service. It would address idle wake delay, but not database round trips or region distance. Render offers Singapore but [cannot change an existing service's region](https://render.com/docs/regions); Supabase offers Singapore but [requires a new project and migration to change regions](https://supabase.com/docs/guides/platform/regions). If Southeast Asia is the priority, first benchmark a disposable Singapore backend against the current Sydney database, then plan a backed-up database migration only if the end-to-end evidence supports it. New service configuration, API URL cutover, storage and authentication settings, and rollback to the original service are material migration risks. None was changed. The remaining fixes need review and release before their production effect can be measured.

## Phase status

| Phase | Status | Remaining evidence or work |
| --- | --- | --- |
| 1 Repository and production audit | COMPLETE | Production provider and regions verified from Vercel, Render, and sanitized startup logs |
| 2 Production measurement | PARTIAL | Before/after release samples captured; more region-specific, throttled runs and INP needed |
| 3 Render backend | PARTIAL | One full 44.209 s first-request wait measured; platform queue and HTTP latency distribution unavailable; entrypoint fix pending release |
| 4 PostgreSQL/regions | PARTIAL | Supabase Sydney pooler and disposable migration/concurrency verification completed; representative plans and RTT isolation unavailable |
| 5 Storefront | PARTIAL | Live hero CLS verified; product-card and independent loading fixes pending release; navigation verification |
| 6 Vercel caching/CDN | PARTIAL | Existing rules reviewed; freshness and invalidation not fully verified |
| 7 Images | PARTIAL | Management logo and hero optimized live; category/card fix removed raw 3.53 MB request locally, pending release |
| 8 JavaScript/frontend | PARTIAL | Bundle transfer inspected; existing lazy overlays retained |
| 9 Management | PARTIAL | Logo transfer reduced live; controlled dashboard gain in draft PR #4; authenticated production dashboard not profiled |
| 10 Production configuration/cost | PARTIAL | Hosting regions and Free limits verified; no setting changes authorized |
| 11 Targets | PARTIAL | CLS live target met in three samples; inconsistent LCP and no field INP evidence; one synthetic Search interaction sampled |
| 12 Regression testing | PARTIAL | Disposable PostgreSQL migration/concurrency tests passed; authenticated browser workflows and representative query plans remain |
| 13 GitHub delivery | PARTIAL | PR #1 merged externally; later fixes are in draft PRs #2–#5 awaiting review |
| 14 Preview/release | PARTIAL | First release verified live; later fixes unshipped, protected preview runtime unavailable |
| 15 Final report | PARTIAL | Initial live after measurements captured; unshipped fixes require follow-up verification |
| User brief: Flutter | PARTIAL | Three Android emulator profile launches measured; signed-in product visibility and pre-change startup remain unmeasured |

The original brief also requests Flutter startup optimization. On a Pixel 5 Android 16 emulator with Flutter 3.47.9, three `flutter run --profile --trace-startup` launches of PR #5 recorded time to first framework frame of 496, 925, and 909 ms (median 909 ms), and time to first rasterized frame of 2,069, 1,055, and 1,015 ms (median 1,055 ms). The first run included the initial profile build, but the startup timestamps exclude build time; subsequent launches used the same installed app and warm emulator. Android logged 35–41 skipped frames during startup. These traces reached the unauthenticated welcome screen, not a product-loaded home screen, and there is no comparable pre-change startup trace. Source review found one SharedPreferences initialization before `runApp`, which restores auth and theme state. The in-memory pagination waits were removed in PR #5, but no app-startup speed claim is made.

To repeat this trace on a connected Android target, run `rtk flutter run --profile --trace-startup -d <device-id> --dart-define=API_URL=https://e-commerce-techstore-bhu7.onrender.com --no-pub` from `mobile-app/`; Flutter writes `build/start_up_info.json`. Use the same app state and emulator temperature when comparing runs.

## Repeat the browser trace

Start a disposable Chrome with remote debugging on port 9223, then run from the repository root:

```bash
rtk proxy node scripts/measure-production.mjs 'https://blue-panda-techstore.vercel.app/' 390 cold
rtk proxy node scripts/measure-production.mjs 'https://blue-panda-techstore-admin.vercel.app/' 1440 cold
rtk proxy node scripts/measure-production.mjs 'https://blue-panda-techstore.vercel.app/' 390 warm search
```

The script opens a new tab for each run and clears its browser cache when `cold` is selected. Run sequentially and report every sample, including slow outliers.
