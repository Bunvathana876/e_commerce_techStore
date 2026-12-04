# Blue Panda production performance audit — 2026-12-04

## Executive summary

The live storefront and management sites both run Vercel deployments of commit `5774f30`. The Render backend also runs `5774f30`; the catalog query improvement in local commit `0080e0d` is not live. The clearest measured transfer costs are a 3.54 MB Logitech hero image and a 2.61 MB management logo. The storefront mobile hero also shifted after product data arrived (CLS 0.169 in two production runs). The changes on this branch target those costs; production before/after results require a release and have **not** been claimed.

## Architecture and deployment

| Component | Verified production placement | Deployment |
| --- | --- | --- |
| Storefront | Vercel, function region `iad1` (US East), project root `storefront/` | Production deployment `dpl_BZoN2bWePmCwe325LLf2p6bm1vu8`, commit `5774f30` |
| Management | Vercel, function region `iad1` (US East), project root `management/` | Production deployment `dpl_BatV9hAx2w2jzHjUkafU5zu1t4W1`, commit `5774f30` |
| Backend | Render Free, Oregon, Docker root `backend/`, one instance, auto-deploy from `main` | Live deploy `dep-dc8lcmm7bikc73b2r17g`, commit `5774f30` |
| Database | Production provider and region not verified | A connected Neon project named `blue-panda-ecommerce` is in Singapore, but its reported last activity was November 8; this does not establish that production uses it. |

Vercel's public response used its Hong Kong edge in one probe, while its server functions are in US East. Render and Vercel are therefore in different US regions. The backend has no configured health-check path in Render. Render supplied no usable HTTP latency, CPU, or restart metric samples for the inspected interval; one memory sample was about 127 MB. No production database URL or secret was inspected or recorded.

The backend is a Render Free web service. Render documents idle spin-down after 15 minutes and roughly one minute to wake. This is a **plan capability**, not a measured cold start in our sample. The observed first `/health` request was 1.16 s, then 0.29 and 0.42 s; the instance was already responsive. [Render Free documentation](https://render.com/docs/free).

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

| Live browser trace | FCP | LCP | CLS | Requests | Encoded transfer |
| --- | ---: | ---: | ---: | ---: | ---: |
| Storefront desktop, cold, n=1 | 1.912 s | 3.484 s | 0.008 | 56 | 4.69 MB |
| Storefront desktop, warm, n=1 | 0.140 s | 1.388 s | 0.008 | 55 | ~7 KB retransfer |
| Storefront mobile viewport, cold, run 1 | 0.532 s | 2.316 s | 0.169 | 38 | 4.65 MB |
| Storefront mobile viewport, cold, run 2 | 0.364 s | 2.684 s | 0.169 | 38 | 4.65 MB |
| Management desktop, cold, n=1 | 1.020 s | 1.584 s | 0 | 25 | 2.83 MB |
| Management mobile viewport, cold, n=1 | 0.284 s | 0.684 s | 0 | 24 | 2.83 MB |

Two storefront mobile samples have median LCP 2.50 s and nearest-rank p95/max 2.68 s. The sample is too small for a meaningful population p95. Browser disk cache was reused only for the explicitly warm run. The browser observer did not capture INP, and the trace did not include a suitable long interaction; Lighthouse score and TBT were not measured. DNS/TCP/TLS phases were not individually recorded in the browser trace.

Network waterfall findings: the Logitech hero PNG transferred 3,536,102 B, about three quarters of mobile page transfer. A layout shift of 0.157 arose when product text expanded the hero and moved the image and following section. The management logo transferred about 2.61 MB at a rendered size of 28–36 px. One warm desktop storefront trace had 18 Fetch requests: two catalog calls and 16 Next navigation/prefetch responses, some repeated. Product and category calls were parallel; their response data appeared only after hydration. The storefront also requested `/favicon.ico`, which returned 404. These are diagnostic observations, not proof that each prefetch caused a user-visible delay.

## Implemented changes and before/after evidence

| Change | Evidence | Status |
| --- | --- | --- |
| Catalog page now uses one SELECT for a populated page; empty-page total remains correct | Isolated query-count regression test. Local six-sample warm median 1.52 s after versus three-sample 1.73 s before; database ping remained ~1 s. | Committed locally in `0080e0d`; not live |
| Management logo is now a 512 px transparent palette PNG at the same path | Source asset ~2.5 MB to 72 KB on disk. Local Next image response was 3,064 B. Visual inspection preserved the panda mark. | Local, not live |
| Storefront hero renders eligible product without probing all candidates, falls through on image failure, reserves mobile text height, and sends the known Logitech image through Next's scoped optimizer | Initial local 390 px trace: CLS 0.182, image transfer 4.31 MB, Logitech PNG 3.54 MB. Subsequent local trace: CLS 0.012, image transfer 0.79 MB; optimized Logitech response 17,160 B in a later cache-cold run. | Local, not live |

Local traces are **not** production after measurements. One local run had LCP 5.10 s and another concurrent trace had anomalous 8.32 s FCP/LCP despite low transfer; there is no supported claim of improved LCP yet. Next image optimization can add work on the first request for an uncached source. The remote pattern only enables `resource.logitech.com/content/dam/logitech/**`; other product hosts keep their existing behavior.

No database schema, index, migration, cache policy, checkout authority, or production setting was changed. Public content is still fetched with its existing cache rules; checkout remains server-authoritative.

## Testing and limits

Storefront after the image/hero change and removal of unused image probes: 100 tests passed, ESLint passed, Next production build passed. Management after the logo change: 106 tests passed, ESLint passed, Next production build passed. A clean `git archive` of commit `29f660c` passed the full backend suite: 840 passed, 4 skipped. The dirty working tree, including unrelated user changes, had previously passed 850 backend tests with 2 skips. Flutter was unchanged and previously passed 215 tests plus analyzer. `git diff --check` passed. Browser smoke checks covered anonymous storefront and management entry pages at desktop/mobile widths; authenticated workflows and Flutter profile-mode startup were not measured. No representative PostgreSQL `EXPLAIN ANALYZE`, migration on disposable PostgreSQL, Render natural idle cold start, or production interaction/INP sample is available.

## GitHub and preview verification

The work is pushed to branch `perf/production-load` as commits `0080e0d` and `29f660c`, with a [draft pull request](https://github.com/Bunvathana876/e_commerce_techStore/pull/1) against `main`. Only task files were staged; the existing unrelated working-tree changes remain local. GitHub returned no Actions workflow runs for this commit; the local `.github/workflows/ci.yml` is untracked and was deliberately not included. Both Vercel status checks passed.

| Preview | Deployment | Verified commit | Build |
| --- | --- | --- | --- |
| [Storefront preview](https://blue-panda-techstore-9505554e7-vathanabun934-2100s-projects.vercel.app/) | `dpl_Cup9MFU6A1ndJ1huzFWCW3n1yTL9` | `29f660c` | Ready |
| [Management preview](https://blue-panda-techstore-admin-gkctyta2i.vercel.app/) | `dpl_GayXSnZuYAs3yrna1LvrHtGaEZKE` | `29f660c` | Ready |

Both previews are behind Vercel deployment protection. Anonymous Chrome is redirected to Vercel login, so a browser paint trace of the actual preview app was **not** obtained. A Vercel CLI preview fetch succeeded, but the command unexpectedly created an automation bypass entry; it was immediately revoked and a follow-up read verified zero bypass entries. No preview was promoted and no production setting was intentionally changed. Production storefront, management, and Render remain on `5774f30`.

The backend Free instance may sleep; [Render's paid 512 MB web instance starts at $7/month](https://render.com/pricing) and does not idle spin down. This is an optional hosting decision, not a code change or purchased service. It would address idle wake delay, but not database round trips or region distance. Roll back the proposed performance commit if image optimization fails on real traffic; Vercel can redeploy the prior production commit. Release should promote tested previews only after review, then confirm the same SHA on storefront, management, and Render and repeat this measurement set.

## Phase status

| Phase | Status | Remaining evidence or work |
| --- | --- | --- |
| 1 Repository and production audit | PARTIAL | Production database connection/provider unverified |
| 2 Production measurement | PARTIAL | More repeated, region-specific, throttled runs; TBT/INP |
| 3 Render backend | PARTIAL | Natural cold start, HTTP metrics, startup duration |
| 4 PostgreSQL/regions | PARTIAL | Production database host/region and representative plans |
| 5 Storefront | PARTIAL | Preview and live before/after LCP, navigation verification |
| 6 Images | PARTIAL | Preview and live image bytes, broader catalog media audit |
| 7 FastAPI | PARTIAL | Catalog query change pending release |
| 8 Caching | PARTIAL | Existing rules reviewed; no new cache introduced |
| 9 Management | PARTIAL | Logo fixed locally; authenticated dashboard not profiled |
| 10 Flutter | NOT TESTED | No connected Android/iOS profile target |
| 11 Targets | PARTIAL | CLS local target met; no live after or INP evidence |
| 12 Regression testing | PARTIAL | Authenticated browser workflows and PostgreSQL migration/concurrency not rerun |
| 13 GitHub delivery | COMPLETE | Draft PR open; no GitHub Actions runs exist for the pushed commit |
| 14 Preview/release | PARTIAL | Both previews built; protected app runtime and production release unverified |
| 15 Final report | PARTIAL | Live after measurements require an approved release |

## Repeat the browser trace

Start a disposable Chrome with remote debugging on port 9223, then run from the repository root:

```bash
rtk proxy node scripts/measure-production.mjs 'https://blue-panda-techstore.vercel.app/' 390 cold
rtk proxy node scripts/measure-production.mjs 'https://blue-panda-techstore-admin.vercel.app/' 1440 cold
```

The script opens a new tab for each run and clears its browser cache when `cold` is selected. Run sequentially and report every sample, including slow outliers.
