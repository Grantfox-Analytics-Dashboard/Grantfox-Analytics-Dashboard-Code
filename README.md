# Grantfox Analytics Dashboard

> A full-stack Stellar blockchain analytics platform with live data ingestion, GraphQL subscriptions, and a sleek React dashboard. Track ledgers, transactions, accounts, and assets in real time — powered by Redis caching, JWT auth, circuit breakers, and Prometheus observability.

![Dashboard Preview](./artifacts/dashboard.png)

---

## What It Does

Grantfox streams live data from the Stellar blockchain via the Horizon API, stores it in PostgreSQL, and serves it through a production-grade GraphQL API. The React frontend renders real-time charts, paginated data tables, and network metrics — all updating automatically.

**The frontend also works in standalone mode**, pulling data directly from the public Stellar Horizon API with no backend required.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Zustand, Apollo Client |
| API | Apollo Server, Express, GraphQL Subscriptions (WebSocket) |
| Indexer | Stellar Horizon SDK, circuit breaker, idempotency tracker |
| Database | PostgreSQL 16, Redis 7 |
| Auth | JWT, bcrypt, API key support |
| Observability | Prometheus metrics, Winston logging, slow query monitoring |
| Testing | Vitest, Jest, Playwright (E2E, cross-browser) |
| Infra | Docker Compose, GitHub Actions CI/CD |

---

## Architecture

```
Stellar Horizon API
        │
        ▼
 packages/indexer       ← streams & validates ledger data
        │
        ▼
   PostgreSQL  ◄──── Redis (cache)
        │                  │
        └──────► packages/api  (Apollo GraphQL + WebSocket)
                        │
                        ▼
              packages/frontend  (React + Vite)
```

### Monorepo packages

| Package | Description |
|---|---|
| `packages/api` | Apollo GraphQL API — auth, subscriptions, rate limiting, caching |
| `packages/frontend` | React dashboard — charts, tables, dark mode, i18n |
| `packages/indexer` | Blockchain ingestion — circuit breaker, backfill, metrics |
| `packages/shared` | Shared TypeScript types, Zod schemas, constants |
| `packages/e2e` | Playwright end-to-end test suite |

---

## Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/) 9.12+
- [Docker Desktop](https://www.docker.com/products/docker-desktop) (for PostgreSQL and Redis)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Start infrastructure

```bash
docker compose up -d postgres redis
```

### 3. Configure environment

```bash
cp packages/api/.env.example packages/api/.env
cp packages/indexer/.env.example packages/indexer/.env
```

The defaults work out of the box with Docker. Key variables:

```env
DATABASE_URL=postgresql://grantfox:grantfox@localhost:5432/grantfox_analytics
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-secret-minimum-32-characters
```

### 4. Run migrations

```bash
pnpm db:migrate
```

### 5. Start all services

```bash
pnpm dev
```

Or individually:

```bash
pnpm dev:indexer   # Blockchain ingestion  → http://localhost:3001
pnpm dev:api       # GraphQL API           → http://localhost:4000
pnpm dev:frontend  # React dashboard       → http://localhost:5173
```

### Frontend-only mode (no backend needed)

The frontend can run standalone against the public Stellar Horizon API:

```bash
pnpm dev:frontend
```

Open **http://localhost:5173** — live mainnet data loads immediately with no setup.

---

## Endpoints

| Service | URL |
|---|---|
| React dashboard | http://localhost:5173 |
| GraphQL playground | http://localhost:4000/graphql |
| API liveness | http://localhost:4000/health/live |
| API readiness | http://localhost:4000/health/ready |
| Prometheus metrics | http://localhost:4000/metrics |
| Indexer health | http://localhost:3001/health |

---

## Key Features

### Data & Performance
- **Real-time ingestion** — Horizon SSE stream with exponential backoff and automatic reconnection
- **Circuit breaker** — wraps all Horizon API calls; trips after 5 failures, recovers after 5 minutes
- **Idempotency** — deduplicates ledger ingestion using a PostgreSQL tracking table
- **Backfill** — parallelised historical ledger backfill with abort signals and progress callbacks
- **Redis caching** — configurable TTLs per data type; cache hit metrics exposed via Prometheus

### API
- **GraphQL subscriptions** — live dashboard updates pushed over WebSocket
- **Cursor-based pagination** — Relay-style connections on all collection types
- **3-tier rate limiting** — separate buckets for API keys, JWT users, and anonymous callers
- **Query complexity analysis** — blocks expensive queries before they hit the database
- **Depth limiting** — prevents deeply nested query attacks

### Auth & Security
- **JWT authentication** — access tokens with configurable expiry
- **API key support** — long-lived keys with `sad_` prefix and independent rate limits
- **Input validation** — Zod schemas on all mutations and query arguments
- **Helmet + CORS** — production-ready HTTP security headers

### Frontend
- **Live charts** — transaction volume visualised across recent ledgers
- **Dark mode** — system preference detection with manual override
- **Internationalisation** — English, Spanish, French, German, Chinese, Japanese
- **Copy-to-clipboard** — truncated hashes and account IDs with one-click copy
- **Offline banner** — graceful degradation when the API is unreachable

### Observability
- **Prometheus metrics** — query counts, cache hit rates, ingestion lag
- **Structured logging** — Winston with request context and sanitised sensitive fields
- **Slow query monitoring** — configurable threshold with automatic logging

---

## Testing

```bash
pnpm test              # all unit tests (Jest + Vitest)
pnpm test:e2e          # Playwright E2E tests
pnpm test:e2e:ui       # Playwright UI mode (interactive)
pnpm test:e2e:chrome   # Chrome only
pnpm test:e2e:firefox  # Firefox only
pnpm test:e2e:webkit   # Safari/WebKit only
```

### Test coverage includes
- API resolver unit tests (auth mutations, query resolvers, subscriptions)
- Auth service tests (JWT, bcrypt, API key validation, role permissions)
- Backfill strategy tests (ranges, idempotency, abort signals, progress callbacks)
- Circuit breaker state machine tests
- Frontend component and hook tests
- 7 Playwright E2E specs across 3 browsers

---

## Database

```bash
pnpm db:migrate           # apply pending migrations
pnpm db:migrate:down      # roll back last migration
pnpm db:migrate:create    # scaffold a new migration file
```

### Schema overview

| Table | Description |
|---|---|
| `ledgers` | Stellar ledger headers |
| `transactions` | Transaction records with XDR |
| `operations` | Individual operations per transaction |
| `accounts` | Account state snapshots |
| `assets` | Asset registry |
| `trustlines` | Account trustline balances |
| `network_metrics` | Aggregated network stats (time-series) |
| `asset_metrics` | Per-asset volume and trade data |
| `account_metrics` | Per-account activity summaries |

---

## Backup & Recovery

Automated PostgreSQL backups run via the `postgres-backup` Docker service.

```bash
pnpm backup:run       # trigger a manual backup
pnpm backup:verify    # verify integrity of the latest backup
pnpm backup:health    # check backup health and retention status
```

---

## CI/CD

GitHub Actions workflows in `.github/workflows/`:

| Workflow | Trigger | What it does |
|---|---|---|
| `ci.yml` | Push / PR to `main` | Lint → unit tests → E2E tests |
| `e2e-tests.yml` | Push to `main` | Dedicated Playwright run |
| `e2e-cross-browser.yml` | Push to `main` | Chrome + Firefox + Safari |

---

## Project Structure

```
grantfox-analytics-dashboard/
├── packages/
│   ├── api/              # GraphQL API server
│   │   ├── src/
│   │   │   ├── resolvers/    # Query, Mutation, Subscription resolvers
│   │   │   ├── services/     # Auth, validation, stats, realtime publisher
│   │   │   ├── database/     # Connection, caching, query monitoring
│   │   │   └── schema/       # GraphQL type definitions
│   │   └── .env.example
│   ├── frontend/         # React dashboard
│   │   ├── src/
│   │   │   ├── components/   # UI components
│   │   │   ├── pages/        # Route pages
│   │   │   ├── hooks/        # Data fetching hooks
│   │   │   ├── store/        # Zustand state
│   │   │   └── i18n/         # Translations (6 languages)
│   │   └── public/
│   ├── indexer/          # Blockchain ingestion service
│   │   ├── src/
│   │   │   ├── circuit-breaker/
│   │   │   ├── idempotency/
│   │   │   ├── metrics/
│   │   │   └── services/
│   │   └── migrations/   # Versioned DB migrations
│   ├── shared/           # Types, schemas, constants
│   └── e2e/              # Playwright test suite
├── scripts/
│   ├── backup/           # PostgreSQL backup scripts
│   └── database/         # Query analysis tooling
├── docker-compose.yml
├── docker-compose.dev.yml
└── pnpm-workspace.yaml
```

---

## Contributing

Commits must follow [Conventional Commits](https://www.conventionalcommits.org/). The `commitlint` and `husky` hooks enforce this automatically.

```
feat: add account filtering by balance range
fix: correct ledger sequence off-by-one in backfill
chore: upgrade pnpm to 9.12.0
docs: update quick start instructions
test: add resolver unit tests for auth mutations
```

---

## License

MIT
