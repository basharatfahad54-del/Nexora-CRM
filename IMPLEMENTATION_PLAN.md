# Nexora CRM — Implementation Plan

## Guiding Rules
- Follow `phase.md` and `AGENTS.md`.
- Build Phase 0 foundation, then Phase 1 Core CRM MVP.
- No fake functionality; every delivered feature end-to-end.
- Keep modular monolith (Next.js + NestJS + PostgreSQL + Prisma).

## Phase 0 — Foundation (Current)

1. **Repo/tooling**
   - Initialize Git (optional but recommended).
   - Create npm workspace monorepo: `apps/web`, `apps/api`.
   - Add shared TS/ESLint/Prettier config and scripts.
2. **Backend foundation (`apps/api`)**
   - NestJS app with modular structure.
   - Global validation pipe, exception filter, response format.
   - Config module with env validation.
   - Prisma module + PostgreSQL connection.
   - Health endpoint.
   - Swagger/OpenAPI setup.
3. **Frontend foundation (`apps/web`)**
   - Next.js App Router + TypeScript + Tailwind.
   - Nexora design tokens (light theme), layout shell (sidebar/topbar).
   - API client, auth session handling, form utilities.
4. **Database**
   - Prisma schema for Phase 1 core entities.
   - Initial migration + synthetic seed (admin/manager/rep, sample CRM data).
5. **Quality**
   - Lint/typecheck/test scripts.
   - Basic CI workflow.
   - Docker Compose for Postgres (and optional app services).

## Phase 1 — Core CRM MVP (Next)

### Slice 1: Auth & users
- Login/logout/me endpoints, password hashing, cookie auth.
- RBAC guards (Admin/Sales Manager/Sales Rep).
- User management (admin create/activate/deactivate).
- Frontend login + protected workspace layout.

### Slice 2: CRM entities
- Companies + Contacts (CRUD, search/filter/pagination, relations).
- Leads (CRUD, status/priority/source, assignment, conversion flow).
- Deals/pipelines/stages + stage history.
- Tasks/activities/notifications.

### Slice 3: Dashboard & reporting
- DB-backed metrics endpoints (date range scoped).
- Dashboard UI with charts/cards/empty states.

### Slice 4: Automation & hardening
- One idempotent automation (Qualified lead -> follow-up task).
- Tests (unit/integration/E2E), security hardening, docs update.

## Milestone Definition
A milestone is done only when: code works, DB integrated, validation/auth enforced, tests/checks run, docs/status updated.
