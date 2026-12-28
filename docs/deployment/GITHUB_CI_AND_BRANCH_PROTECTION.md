# GitHub Actions CI & Branch Protection Guide

This guide documents the continuous integration pipeline in [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), recommended GitHub branch protection rules for `main`, and how to verify CI runs safely without triggering unintended production deployments.

---

## 1. CI Pipeline Overview

`Blue Panda CI` (`.github/workflows/ci.yml`) runs on pull requests targeting `main`, pushes to `main`, and manual `workflow_dispatch`. It enforces least-privilege permissions (`contents: read`), uses zero repository secrets, does **not** deploy to production, and excludes the deprecated `web-app/` directory.

| Job ID | Required Status Check Name | Runtime | Isolation & Coverage | Timeout |
|---|---|---|---|---:|
| `backend` | `Backend (Python 3.12, PostgreSQL & Redis)` | Python `3.12` + PostgreSQL server binaries + `redis:7.4-alpine` + Node `24.x` | Temporary SQLite & upload dir (`conftest.py`), ephemeral Unix-socket PostgreSQL clusters (`/tmp/bp-pg-*`) for Alembic migrations & concurrency, loopback Redis (`127.0.0.1:6389`) for distributed Lua/multiprocess rate limiting, cross-stack Storefront cart test, and hard gate failing if any test is skipped (`skipped > 0`). | 15m |
| `storefront` | `Storefront (Node 24)` | Node.js `24.x` | Verifies `./scripts/run-next.mjs`, `npm ci`, `npm test`, `npm run lint`, and `npm run build` using synthetic `https://*.example.com` public URLs with `STRICT_PRODUCTION_URLS=true`. | 10m |
| `management` | `Management (Node 24)` | Node.js `24.x` | Verifies `./scripts/run-next.mjs`, `npm ci`, `npm test`, `npm run lint`, and `npm run build` using synthetic `https://*.example.com` public URLs with `STRICT_PRODUCTION_URLS=true`. | 10m |
| `flutter` | `Flutter Mobile (Analyze & Test)` | Flutter `stable` | Runs `flutter pub get`, `flutter analyze`, and `flutter test` against isolated test providers/mocks. | 15m |

---

## 2. Recommended GitHub Branch Protection (`main`)

Configure a Branch Ruleset (recommended: **Settings -> Rules -> Rulesets -> New branch ruleset**) targeting the default branch (`main`):

### Target & Enforcement
- **Ruleset Name:** `Protect main`
- **Enforcement status:** `Active`
- **Target branches:** Include default branch (`main`)

### Required Rules
1. **Restrict deletions:** Enabled (prevent deleting `main`).
2. **Block force pushes:** Enabled (preserve linear/audited history and prevent secret-scan evasion).
3. **Require a pull request before merging:** Enabled
   - **Required approvals:** `1` (or `0` while operating as a solo maintainer who still merges exclusively via PRs so CI gates run before `main` advances).
   - **Dismiss stale pull request approvals when new commits are pushed:** Enabled.
   - **Require conversation resolution before merging:** Enabled.
4. **Require status checks to pass before merging:** Enabled
   - **Require branches to be up to date before merging:** Enabled (ensures combined changes pass together).
   - **Required status checks (source: `GitHub Actions`):**
     - `Backend (Python 3.12, PostgreSQL & Redis)`
     - `Storefront (Node 24)`
     - `Management (Node 24)`
     - `Flutter Mobile (Analyze & Test)`

> **Note:** GitHub populates the status check picker only after `.github/workflows/ci.yml` has executed at least once on GitHub. Push the workflow on a feature branch and open a draft/review PR first, let all four jobs finish once, and then add the four check names above to the ruleset.

---

## 3. Pre-Push Checklist & Render Auto-Deploy Precaution

1. **Stage untracked launcher and test files:** Ensure `storefront/scripts/run-next.mjs`, `management/scripts/run-next.mjs`, `storefront/src/lib/__tests__/dev-port-launcher.test.mjs`, and `management/src/lib/__tests__/dev-port-launcher.test.mjs` are committed alongside `storefront/package.json` and `management/package.json`.
2. **Test on a feature branch first (not `main`):** Because Render auto-deploy may watch `main`, push a feature branch (for example, `ci/github-actions-pipeline`) and open a Pull Request against `main` to verify all four GitHub Actions jobs without triggering a live Render deployment.
3. **Disable unreviewed auto-deploy if desired:** In Render (`e_commerce_techStore` -> Settings -> Build & Deploy), set **Auto-Deploy** to `No` (or `After CI Checks Pass` once GitHub checks are active) until production deployment gates are explicitly approved.
