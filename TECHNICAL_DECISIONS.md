# Nexora CRM — Technical Decisions

## TD-001 — Modular monolith
- **Decision:** Use modular monolith (NestJS API + Next.js web) instead of microservices.
- **Reason:** Matches `phase.md`, simplest maintainable path for Phase 0/1.
- **Status:** Accepted.

## TD-002 — Stack
- **Decision:** Next.js + React + TypeScript; NestJS + TypeScript; PostgreSQL + Prisma; Tailwind + shadcn/ui-style components; Jest; REST + Swagger.
- **Reason:** Explicitly recommended by project docs and `phase.md`.
- **Status:** Accepted.

## TD-003 — Monorepo with npm workspaces
- **Decision:** Use npm workspaces (`apps/*`) because npm is available; pnpm/docker not detected.
- **Reason:** Lowest-friction, works with installed tooling.
- **Status:** Accepted.

## TD-004 — Auth strategy
- **Decision:** JWT access token in an httpOnly cookie; passwords hashed with bcryptjs; backend RBAC guards. Refresh-token flow is not implemented.
- **Reason:** Secure, simple for SPA/Next+Nest, supports protected routes/API.
- **Status:** Accepted for Phase 1 baseline.

## TD-005 — IDs and deletion
- **Decision:** UUID primary keys; soft-archive (`archived_at`) for core CRM records.
- **Reason:** Consistent with DATABASE.md; preserves business history.
- **Status:** Accepted.

## TD-006 — API conventions
- **Decision:** `/v1` prefix, JSON responses, global validation pipe, consistent error shape, Swagger docs.
- **Reason:** Required by docs; supports frontend integration.
- **Status:** Accepted.

## TD-007 — Local DB fallback
- **Decision:** Provide Prisma schema + Docker Compose for Postgres; if Docker/DB unavailable, keep app runnable with clear env/setup errors and continue non-DB work.
- **Reason:** Environment may lack DB runtime; still need production-ready config.
- **Status:** Accepted.

## TD-008 — Git
- **Decision:** Initialize Git repo before major scaffold if none exists.
- **Reason:** Change tracking requested by workflow.
- **Status:** Pending execution.
