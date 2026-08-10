# Rollentz — Phase 0: Architecture & Data Model

## 1. What Rollentz Is

A Feature Flag + Experimentation BaaS. Teams install an SDK (or call the REST/Edge
API) from their apps, and Rollentz tells them: *is this flag on for this user, and
which variation should they see*. On top of that: gradual rollouts (percentage-based),
user segmentation (reusable targeting audiences), and A/B experiments with goal
tracking and stats.

## 2. Repo Layout (npm workspaces monorepo)

```
rollentz/
├── package.json                  # root workspaces config
├── .env.example
├── .gitignore
├── docker-compose.yml            # postgres for local dev
├── packages/
│   └── shared/                   # shared TS types, Zod schemas, constants — used by ALL 4 apps
│       ├── src/
│       │   ├── types/
│       │   ├── schemas/          # zod schemas shared between services + frontend
│       │   ├── constants/        # plan limits, roles, enums mirrored from Prisma
│       │   └── index.ts
│       └── package.json
├── apps/
│   ├── web/                      # Next.js + TS frontend
│   │   ├── next.config.ts        # rewrites() proxy to the 3 services — single file, no separate API layer
│   │   └── ...
│   ├── auth-service/             # microservice 1
│   │   ├── src/
│   │   ├── prisma/ -> symlink to packages/db (shared schema, one DB)
│   │   └── package.json
│   ├── admin-service/            # microservice 2
│   │   ├── src/
│   │   └── package.json
│   └── core-service/             # microservice 3 — the actual BaaS (flags, segments, experiments)
│       ├── src/
│       └── package.json
└── packages/db/                  # single Prisma schema shared by all 3 backend services
    ├── schema.prisma
    └── package.json               # exports generated Prisma client
```

All 3 backend services point at the **same PostgreSQL database** through **one shared
Prisma schema** (`packages/db`). Each service only imports/uses the models it needs —
this keeps a single source of truth for the data model without merging the services'
codebases. This is the standard pattern for a Prisma + microservices monorepo.

## 3. Services & Ports (local dev)

| Service | Port | Owns |
|---|---|---|
| `web` (Next.js) | 3000 | UI only, no business logic |
| `auth-service` | 4001 | signup/login/OTP/refresh-rotation/logout/password-reset/org invites accept, issues JWTs for both regular users and platform admins |
| `admin-service` | 4002 | platform admin dashboard data, user block/unblock, org oversight, platform-wide analytics, seeding triggers — **every route requires an admin JWT**, verified via a shared JWT secret/public key, not by calling auth-service over HTTP per request |
| `core-service` | 4003 | projects, environments, flags, targeting rules, segments, experiments, SDK evaluation endpoint, webhooks, event ingestion |

## 4. Next.js ⟷ Backend: single-file proxy

Exactly your Vite pattern, via `next.config.ts`'s `rewrites()` — no separate API
routes layer, no middleman:

```ts
// apps/web/next.config.ts
import type { NextConfig } from "next";

const AUTH_SERVICE = process.env.AUTH_SERVICE_URL || "http://localhost:4001";
const ADMIN_SERVICE = process.env.ADMIN_SERVICE_URL || "http://localhost:4002";
const CORE_SERVICE = process.env.CORE_SERVICE_URL || "http://localhost:4003";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      { source: "/api/auth/:path*", destination: `${AUTH_SERVICE}/:path*` },
      { source: "/api/admin/:path*", destination: `${ADMIN_SERVICE}/:path*` },
      { source: "/api/core/:path*", destination: `${CORE_SERVICE}/:path*` },
    ];
  },
};

export default nextConfig;
```

Frontend always calls `/api/auth/...`, `/api/admin/...`, `/api/core/...` — Next.js
transparently forwards to whichever service owns it, same mental model as your Vite
proxy config. In production this becomes real URLs (behind a load balancer/Nginx) via
the same env vars.

## 5. Auth & Cross-Service Trust

- `auth-service` is the only service that issues tokens: short-lived **access JWT**
  (15 min) + long-lived **refresh token** (rotating, stored hashed in DB, httpOnly
  secure cookie).
- `admin-service` and `core-service` **do not call auth-service to validate every
  request** (that would create a hard runtime dependency + latency). They verify the
  JWT signature locally using a shared secret (`JWT_ACCESS_SECRET`), read role/org
  claims from the token, and re-check live status (blocked? role changed?) against the
  DB only where it matters (e.g. admin actions, billing-sensitive actions).
- Admin login goes through the **same** `auth-service`, just with a `PLATFORM_ADMIN`/`SUPPORT_ADMIN`
  role check baked into the response — one auth flow for everyone, as you specified.

## 6. Subscription-Gated Multi-Tenancy

- A `User` can belong to multiple `Organization`s via `Membership` (role-based:
  OWNER/ADMIN/MEMBER/VIEWER).
- Each `Organization` has exactly one active `Subscription`, pointing at a `Plan`.
- `Plan` rows define hard limits: `maxProjects`, `maxEnvironmentsPerProject`,
  `maxFlagsPerProject`, `maxSeats`, `maxMonthlyEvaluations`, `maxExperiments`.
- `core-service` checks these limits at creation time (e.g. "create project" checks
  `Organization.projects.count() < plan.maxProjects`) — enforced server-side, not just
  UI-side.
- Seed data (Phase 8) will include 4 default plans: FREE, STARTER, PRO, ENTERPRISE.

## 7. AI Feature + Fallback Strategy (applies from Phase 2 onward)

Every AI-touching feature (suggested rollout %, anomaly detection on evaluation
metrics, AI-generated release notes/flag descriptions) will be wrapped in a service
function with this shape, so the frontend/API contract never changes based on whether
AI is available:

```
async function getAIInsight(input) {
  if (!OPENAI_API_KEY configured) return deterministicFallback(input);
  try {
    return await callOpenAI(input);
  } catch (err) {
    log error, return deterministicFallback(input);
  }
}
```

Each fallback is real logic, not a placeholder — e.g. "suggested rollout %" fallback
uses a fixed ramp schedule (1% → 5% → 25% → 50% → 100% over configurable steps) based
on time-since-flag-created and error-rate thresholds you define; "anomaly detection"
fallback uses a simple statistical z-score/threshold check on evaluation counts instead
of an LLM call. Full implementation lands in Phase 2.

## 8. Tech Stack Per Service

- **web**: Next.js 15 (App Router) + TypeScript, Tailwind, next/font, next themes
  (custom context, not next-themes' built-in dark/light-only assumption), Recharts,
  SweetAlert2, lucide-react, next-seo/metadata API.
- **auth-service / admin-service / core-service**: Express + TypeScript, Zod for all
  input validation, Prisma client (shared schema), helmet, express-rate-limit, cors
  (locked to frontend origin), argon2 for password hashing, jsonwebtoken, pino for
  logging.
- **DB**: PostgreSQL, single instance, single schema, service-scoped access via Prisma.
