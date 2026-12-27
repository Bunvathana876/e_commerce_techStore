# Blue Panda E-Commerce Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.141+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.12+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Flutter](https://img.shields.io/badge/Flutter-3.11+-02569B?style=for-the-badge&logo=flutter&logoColor=white)](https://flutter.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)

**Blue Panda** is a full-stack, multi-client e-commerce marketplace monorepo. It connects a **FastAPI** REST API and **PostgreSQL** database to three independent clients: a **Next.js 16** customer storefront, a **Next.js 16** admin/seller management & POS portal, and a **Flutter** mobile app for Android and iOS.

---

## Contents

- [How It Fits Together](#how-it-fits-together)
- [Apps & Services](#apps--services)
- [Key Features](#key-features)
- [Quick Start (Docker)](#quick-start-docker)
- [Run Each App Locally](#run-each-app-locally)
- [Running the Mobile App Online & Store Release](#running-the-mobile-app-online--store-release)
- [Testing & CI](#testing--ci)
- [Security & Current Scope](#security--current-scope)
- [Project Layout](#project-layout)
- [Documentation](#documentation)

---

## How It Fits Together

All clients talk to one shared FastAPI backend (Web apps use `/api`, Mobile uses `/api/v1`):

```mermaid
flowchart LR
    Storefront["Customer Storefront<br/>Next.js 16 · :3000"] -->|"/api"| API
    Management["Management & POS<br/>Next.js 16 · :3001"] -->|"/api"| API
    Mobile["Mobile App (com.bluepanda.shop)<br/>Flutter 3 · Android / iOS"] -->|"/api/v1"| API

    API["FastAPI Backend<br/>Python 3.12 · :8000"] --> DB[("PostgreSQL 16<br/>:5433 / 5432")]
    API -.->|"Optional"| Redis[("Redis<br/>Rate Limiting")]
    API -.->|"Optional"| Stripe["Stripe API<br/>Card Payments"]
```

---

## Apps & Services

| Folder | Tech Stack | What It Does | Local URL |
| :--- | :--- | :--- | :--- |
| **`storefront/`** | Next.js 16, React 19, Tailwind CSS 4, Zustand | Customer shopping website | `http://localhost:3000` |
| **`management/`** | Next.js 16, React 19, Tailwind CSS 4 | Admin dashboard, POS terminal, Seller Center | `http://localhost:3001` |
| **`mobile-app/`** | Flutter 3, Dart 3, Material 3, Provider | Android & iOS customer shopping app | Emulator / Device |
| **`backend/`** | FastAPI, SQLAlchemy 2, Pydantic 2, Alembic | REST API, auth, commerce & payments | `http://localhost:8000` |
| **`deploy/`** | Docker Compose, Caddy, Shell scripts | Production VPS setup, backups & TLS | Server-configured |
| **`web-app/`** | Next.js 16 | Legacy combined web app (kept for reference) | Separate run only |

---

## Key Features

### Customer Storefront (`storefront/`)
- **Browse & Search:** Category, price, rating, and stock filters, plus a `Cmd+K` instant search dialog and Quick View modal.
- **Compare & Save:** Side-by-side product comparison, wishlist comparison, recently viewed rail, and interactive 5★–1★ review breakdowns.
- **Cart & Checkout:** Slide-out cart drawer, live free-shipping progress, server-validated coupons, Cash on Delivery (COD) and Stripe card checkout, and order CSV/JSON exports.

### Management Portal, Seller Center & POS (`management/`)
- **Admin Dashboard & Analytics:** Revenue KPIs, daily revenue charts, inventory alerts, and an Admin Command Palette (`Cmd+K`).
- **Catalog & Bulk Operations:** Product/category CRUD, bulk product updates, validated CSV catalog import, and bulk order status updates.
- **POS Terminal:** Fast cashier checkout with product search, parked carts, cash/card calculations, and 80mm / 58mm thermal receipt printing.
- **Multi-Vendor Seller Center (`/seller`):** Role-scoped portal for sellers to manage their store profile, products, and orders.
- **Data Export Center & Operations:** Filter-aware CSV/JSON exports, review moderation, suppliers, refunds, coupons, and notifications.

### Mobile App (`mobile-app/`)
- **Blue Panda 2.0 UI:** Unified light & dark Material 3 design system (`Plus Jakarta Sans`), tabular prices, responsive grids, shimmer loaders, and clean empty/error states.
- **Online-Ready Networking:** Automatic single-flight JWT refresh-token rotation on `401`, cloud cold-start `GET` retry resilience, 30s timeouts, and HTTPS enforcement in release builds.
- **Full Customer Flow:** Product discovery, ratings & reviews, remote cart & wishlist sync, live backend coupons & shipping rules, saved delivery addresses, Stripe card + COD checkout, order tracking, password change, and sign-out-all-devices.
- **Store Release Configured:** Production ID `com.bluepanda.shop` (Android & iOS), R8/ProGuard Stripe rules, HTTPS-only network policy, and a release build script (`mobile-app/scripts/build_release.sh`).

### FastAPI Backend (`backend/`)
- **Security & Auth:** Bcrypt hashing, JWT access tokens + rotating refresh tokens with revocation, server-side RBAC (`admin`, `seller`, `customer`), rate limiting (Redis or in-memory), password strength policy, and email password reset.
- **Commerce Integrity:** Server-calculated totals, stock locking, idempotency keys, order state machine, Stripe PaymentIntents + webhook verification, inventory ledger, and Alembic migrations.
- **API Docs:** Built-in Swagger UI at `http://localhost:8000/docs` and ReDoc at `http://localhost:8000/redoc`.

---

## Quick Start (Docker)

**Requirements:** [Docker Desktop](https://www.docker.com/) (or Docker Engine + Compose) and Git.

```bash
# 1. Clone the repository
git clone https://github.com/Bunvathana876/e_commerce_techStore.git
cd e_commerce_techStore

# 2. Create your local environment file
cp .env.example .env

# 3. Start Backend, Storefront, Management Portal, and pgAdmin
chmod +x run.sh
./run.sh
```

> **Need a local PostgreSQL container too?** Run with the `container-db` profile:
> ```bash
> ./run.sh --container-db
> # or: docker compose --profile container-db up --build -d
> ```

| Service | Local Address |
| :--- | :--- |
| Customer Storefront | `http://localhost:3000` |
| Management Portal & POS | `http://localhost:3001` |
| FastAPI Backend | `http://localhost:8000` |
| Swagger API Docs | `http://localhost:8000/docs` |
| Backend Healthcheck | `http://localhost:8000/health` |
| pgAdmin 4 | `http://localhost:5050` |

---

## Run Each App Locally

### 1. Backend (`backend/`)
Requires **Python 3.12+** and PostgreSQL.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env             # Set DATABASE_URL and JWT_SECRET_KEY
alembic upgrade head
python3 -m scripts.create_admin --email admin@example.com --name "System Admin"
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### 2. Customer Storefront (`storefront/`)
Requires **Node.js 24+**.

```bash
cd storefront
npm install
cp .env.example .env.local
npm run dev
```

### 3. Management Portal (`management/`)
Requires **Node.js 24+**.

```bash
cd management
npm install
cp .env.example .env.local
npm run dev
```

### 4. Mobile App (`mobile-app/`)
Requires **Flutter 3.11+** (Dart 3+) and Android Studio or Xcode.

```bash
cd mobile-app
flutter pub get
flutter run
```

Point to a specific backend host (do **not** add `/api` — mobile endpoints already include `/api/v1`):

```bash
# Android Emulator -> host machine
flutter run --dart-define=API_URL=http://10.0.2.2:8000

# Physical phone on the same Wi-Fi network
flutter run --dart-define=API_URL=http://192.168.1.X:8000
```

---

## Running the Mobile App Online & Store Release

When your FastAPI backend is deployed on HTTPS (e.g., Render, VPS, or cloud host):

```bash
cd mobile-app
cp env.prod.json.example env.prod.json
# Edit env.prod.json -> { "API_URL": "https://api.your-domain.com" }

# Test against your live backend
flutter run --dart-define-from-file=env.prod.json

# Build signed release bundles (after setting up signing keys)
./scripts/build_release.sh android-aab   # Google Play (.aab)
./scripts/build_release.sh android-apk   # Direct Android install (.apk)
./scripts/build_release.sh ios-ipa       # TestFlight / App Store (.ipa)
```

See [`mobile-app/RELEASE_GUIDE.md`](mobile-app/RELEASE_GUIDE.md) for the full Android keystore and iOS Xcode signing walkthrough.

---

## Testing & CI

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs automated tests, static analysis, and strict production builds across all four stacks on every push and pull request.

| Stack | Command |
| :--- | :--- |
| **Backend** | `cd backend && pytest -q` |
| **Storefront** | `cd storefront && npm test && npm run lint && npm run build` |
| **Management** | `cd management && npm test && npm run lint && npm run build` |
| **Mobile App** | `cd mobile-app && flutter analyze && flutter test` *(220 tests passing)* |

---

## Security & Current Scope

- **Payments:** Supports **Cash on Delivery (COD)** and **Stripe Credit / Debit Card** (`PaymentIntent` + webhook verification when Stripe keys are configured on the backend).
- **Notifications:** Stored in PostgreSQL and synced in-app (not APNs/FCM push notifications).
- **Order Tracking:** Backed by database shipment records and status events (no external courier webhook integration yet).
- **Secrets Hygiene:** Real `.env` files, `mobile-app/env.prod.json`, `mobile-app/android/key.properties`, and signing keystores (`*.jks`, `*.keystore`, `*.p8`, `*.p12`) are excluded via `.gitignore`. Never commit real credentials.

---

## Project Layout

```text
e-commerce/
├── backend/              # FastAPI API, SQLAlchemy 2 models, services, Alembic migrations, pytest
├── storefront/           # Customer web app (Next.js 16 App Router)
├── management/           # Admin dashboard, Seller Center & POS (Next.js 16 App Router)
├── mobile-app/           # Flutter mobile app (Android / iOS, release scripts & guide)
├── deploy/               # Production Docker Compose, Caddy TLS config & backup/restore scripts
├── docs/                 # Architecture plans, audits & deployment runbooks
├── pgadmin/              # pgAdmin 4 local server config
├── .github/workflows/    # CI pipeline (Backend + Storefront + Management + Flutter)
├── docker-compose.yml    # Local multi-container stack
├── .env.example          # Environment variable template
└── run.sh                # One-click local Docker launcher
```

---

## Documentation

- [Documentation Index](docs/README.md)
- [Mobile Online Release Guide](mobile-app/RELEASE_GUIDE.md)
- [VPS Production Deployment Runbook](docs/deployment/VPS_DEPLOYMENT_RUNBOOK.md)
- [Production Readiness Report](docs/deployment/PRODUCTION_READINESS_REPORT.md)
- [Git & Secret Policy](docs/deployment/PRODUCTION_GIT_SECRET_POLICY.md)
- [Administrator Bootstrap Guide](docs/database-and-backend/ADMIN_BOOTSTRAP_PLAN.md)
- [Storefront UI Redesign Plan](docs/architecture/STOREFRONT_UI_REDESIGN_PLAN.md)
- [Multi-Vendor Marketplace Architecture](docs/architecture/MARKETPLACE_ARCHITECTURE_PLAN.md)
