# Nexora CRM — Project Status

**Last updated:** 2026-12-16 — Smart import, grounded email, campaigns, and delivery verification pass<br>
**Current phase:** Phase 1 core CRM implemented; documented Phase 2/3/5/6 extensions added without fake functionality<br>
**Overall status:** API and web typechecks and production builds pass; 9 Jest suites / 32 tests pass; both Prisma migrations are applied and `prisma migrate status` reports the database up to date. Authenticated smoke tests verified CSV upload, validation, execution, grounded email generation, campaign create/approve, and safe blocking of send until a provider is configured. Actual Vercel deployment remains blocked by credentials/network, the custom domain name, and the final public API base URL.

## Implemented

### Phase 0 — Foundation
- [x] Git repository initialized.
- [x] npm workspace root created (`package.json`) with dev/build/lint/test scripts.
- [x] Docker Compose added for PostgreSQL 16 (`docker-compose.yml`).
- [x] `.env.example` exists with safe placeholders.
- [x] API foundation:
  - NestJS app with global prefix `/v1`, CORS, helmet, cookie parser, global validation pipe, exception filter.
  - Swagger setup at `/api/docs` (verified HTTP 200).
  - Health endpoint at `/health` (verified HTTP 200).
  - Prisma module/service (graceful degradation; DB-backed routes require DB).
- [x] Frontend foundation:
  - Next.js App Router + TypeScript + Tailwind.
  - Nexora design tokens and typography scale.
  - Login page wired to real API endpoint.
  - Dashboard shell that authenticates against `/auth/me`.
  - Shared 401 handling: protected pages show `Sign in to view live data.` and open the real sign-in dialog; successful sign-in reloads the page so all API-backed views refetch with the session cookie.
  - Cross-platform root `npm run dev` script starts API and web together (Windows-safe).
  - Production build verified.
- [x] CI workflow added (`.github/workflows/ci.yml`).
- [x] Jest tests added (auth service + health controller + companies + contacts).
- [x] Prisma schema for core entities: users, companies, contacts, leads, pipelines, stages, deals, stage history, tasks, activities, notifications.
- [x] Initial Prisma migration generated from schema (`apps/api/prisma/migrations/20261216064118_init/migration.sql`).
- [x] Seed script added with synthetic admin/rep/pipeline/sample CRM records.
- [x] Auth endpoints implemented: `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`.
- [x] User management implemented: create/list/set status with RBAC guards.
- [x] Shared API utilities: current-user decorator, pagination query DTO, ownership scope helper.
- [x] **Companies API implemented:** list/search/filter/sort/pagination, create, get, update, archive, restore. Ownership scoping enforced (Admin/Manager see all; Rep sees owned records). Duplicate name check, owner validation, archived filtering.
- [x] **Contacts API implemented:** list/search/filter/sort/pagination, create, get, update, archive, restore. Duplicate email check, company link validation, ownership scoping.
- [x] **Web pages for Companies and Contacts** with search, create/edit forms, archive/restore, loading/empty/error states.
- [x] **PostgreSQL 16 runtime** — database `nexora_crm` created and running locally; `prisma db push` synced schema; seed script populated admin/rep/company/contact data.
- [x] **DB-backed integration verified** — Prisma Client generated, queries return expected records.
- [x] **Leads API implemented:** list/search/filter/sort/pagination, create, get, update, archive/restore. Status/priority/source enums, assignment, duplicate name check, ownership scoping.
- [x] **Leads frontend UI** — `/leads` page with search, create/edit forms, archive/restore, loading/empty/error states, Tailwind-styled.
- [x] **Deal/pipeline/stage history endpoints** — Deal CRUD, stage transitions with transactional history insertion, default pipeline with 6 stages, archive/restore.
- [x] **Unit tests:** 5 API suites, 19 tests passing, including Customer 360 scope and dashboard aggregation coverage.
- [x] **Company Customer 360:** protected, paginated related records and activity timeline with ownership scoping; authenticated API responses verified against seeded data.
- [x] **Dashboard charts:** lead status/source breakdowns use permission-scoped database aggregation; synthetic demo records populate charts for local development.

### Phase 1 — Core CRM MVP
- [x] Prisma schema for core entities.
- [x] Initial Prisma migration generated from schema.
- [x] Seed script with synthetic admin/rep/pipeline/sample CRM records.
- [x] Auth endpoints: login/logout, session management, RBAC.
- [x] User management: create/list/set status with RBAC.
- [x] Shared API utilities: current-user decorator, pagination query DTO, ownership scope helper.
- [x] **Companies API** with search, filter, sort, pagination, archive/restore, duplicate validation.
- [x] **Contacts API** with search, filter, sort, pagination, archive/restore, duplicate validation, company linking.
- [x] **Web pages for Companies and Contacts** with CRUD, search, archive/restore.
- [x] **PostgreSQL 16 runtime** — database `nexora_crm` created and running; seed data populated.
- [x] **Leads API** with CRUD, archive/restore, status/priority/source, assignment.
- [x] **Leads frontend UI** — `/leads` page with search, create/edit forms, archive/restore, loading/empty/error states.
- [x] **Deal/pipeline/stage history** — Deal CRUD, stage changes with history insertion (transactional), default pipeline with 6 stages (Prospecting → Qualification → Proposal → Negotiation → Closing → Won/Lost), archive/restore.
- [x] **Unit tests:** 9 API suites, 32 tests passing, including Customer 360, dashboard, import parser, AI grounding, consent, duplicate-send, and queue safety coverage.

### Smart Import and Communication (verified in this pass)
- [x] **Smart CSV/XLSX import** — multipart upload with 10 MB / 5,000 row limits, heuristic and AI-assisted mapping, manual remap, staged valid/invalid/duplicate rows, preview, per-row create/update/skip resolution, transactional execution, error report download, history, audit log, and RBAC/ownership scope.
- [x] **Background import queue** — files over 100 rows are queued and exposed through job status; the queue is process-local and in-memory, not durable across API restarts.
- [x] **Grounded AI email generation** — shared server-side `AiClientService`; drafts use only CRM facts, reject ungrounded output, and fall back to deterministic CRM-only text. No email is auto-sent.
- [x] **Consent and suppression** — opt-in fields on leads/contacts, signed unsubscribe links to the public `/unsubscribe` page, suppression list, and rechecks at generation, campaign creation, approval, queue time, and retry.
- [x] **Individual and campaign sending** — explicit `confirm: true` for one-off sends, approval-gated campaigns, dedupe keys, personalized previews, rate-limited queue, message history, retry, templates, provider webhook verification, and audit logs.
- [x] **Frontend workflows** — `/imports`, `/imports/[id]`, `/email`, `/email/generate`, `/email/campaigns`, `/email/campaigns/new`, `/email/campaigns/[id]`, `/email/templates`, `/email/history`, `/email/suppressions`, and public `/unsubscribe`.
- [x] **Database** — feature migration `20261216082138_add_smart_import_email` applied; `prisma migrate status` reports up to date.
- [x] **Verification** — root typecheck and build pass (29 generated web routes); 9 suites / 32 tests pass; authenticated smoke test imported one valid row from a two-row CSV and rejected one invalid row.

### Partially Implemented
- [x] **Tasks and Activities** — CRUD APIs and UI are implemented.
- [x] **Dashboard metrics from DB** — permission-scoped summary, pipeline, task, and lead status/source data are implemented; charts use persisted records.
- [ ] **Automation** — a basic duplicate-safe handler exists; duplicate-event tests and broader workflow tooling remain.
- [ ] **AI** — grounded lead summaries, import mapping, and editable email drafts exist with provider fallback; usage logging, cost controls, and broader AI workspace features remain.
- [ ] **Queue durability** — large imports and bulk email use process-local in-memory queues; Redis/durable jobs are not implemented.
- [ ] **Email delivery** — provider integration is complete, but no key or verified sender is configured locally, so real delivery is safely disabled.

### Not Implemented
- Lead-to-deal conversion flow.
- Full RBAC record-level scoping beyond MVP rule for leads/deals/tasks.
- Notifications UI and a full automation studio.
- Broader AI workspace, OAuth inbox sync, calendar/meeting integrations, WhatsApp/call logging, audience segmentation, and campaign attribution.
- E2E tests for Phase 1 demo journey.

## Local Environment
| Command | Result |
|---|---|
| API `npm install` | Completed (Prisma pinned to 6.5.0) |
| API `npx prisma generate` | Generated Prisma Client v6.5.0 |
| API `npx tsc --noEmit` | Passed |
| API `npm run build` | Passed |
| API `npm test` | **9 suites, 32 tests passed** |
| Web `npx tsc --noEmit` | Passed |
| Web `npm run lint` | Passed |
| Root `npm run typecheck` | Passed |
| Root `npm run build` | Passed (`nest build` and optimized `next build`; 29 web routes generated) |
| API runtime `npm start` + `GET /health` | HTTP 200 |
| `GET /api/docs` | HTTP 200 |
| PostgreSQL 16 runtime | Running; database `nexora_crm` populated with synthetic demo data |
| `npx prisma migrate status` | Database schema up to date; both committed migrations applied |
| `npm run prisma:seed` | Passed: 10 companies, 15 contacts, 10 leads, 12 deals, 12 tasks, 7 activities |
| Authenticated Customer 360 and dashboard API checks | Passed; related-record scope and database-backed lead breakdowns returned expected seeded results |
| Authenticated smoke test (2026-12-16) | Passed: email status/recipients/generation, campaign create/approve, CSV upload/validation/execution, invalid unsubscribe token, unsigned webhook |
| Campaign send without provider key | Correctly blocked with 503 and an actionable configuration message; no fake success |
| `demo_company_leads.csv` import (2026-12-16) | Passed: 30/30 rows detected and validated; 30 companies and 30 associated leads created and verified through the API |
| Local unauthorized UX fix (2026-12-16) | Verified API returns `401 Unauthorized` without a session cookie; web client maps that to a sign-in prompt and opens the auth dialog instead of printing the raw message |

## Credentials / External Dependencies
- Local Postgres 16 running (confirmed port 5432 listener).
- Login seeded credentials (development only): `admin@nexora.local / Admin@12345` and `rep@nexora.local / Admin@12345`.
- No OpenAI, Resend/SendGrid, Google, or WhatsApp credentials configured locally.
- Email sending is intentionally disabled until `EMAIL_PROVIDER`, a provider key, and `EMAIL_FROM` are set on the API server.
- Webhook event processing is intentionally disabled until `RESEND_WEBHOOK_SECRET` is set on the API server.

## Known Issues
- npm workspace installs are fragile in this environment because the root workspace + npm 11 arborist reports `Invalid Version` when adding packages from workspace subdirectories. Workaround used: temporarily rename root `package.json` during sub-app installs.
- API lint script is currently `tsc --noEmit` because `@typescript-eslint` tooling was not reliably installable; web lint remains ESLint.
- bcryptjs was installed manually (via `npm pack` + tar) because `npm install` of the package itself failed with `Invalid Version`.
- The local database migration history was regenerated and baselined: both committed migrations are applied and `prisma migrate status` is clean.
- Import and bulk-email queues are process-local and in-memory; queued work does not survive an API restart. Durable queueing is an open decision.
- `npm install` reports 49 dependency vulnerabilities and unapproved install scripts; dependency hardening remains open.
- GitHub push and Vercel deployment could not complete from this environment because outbound connections to github.com:443 and api.vercel.com timed out. No deployment is claimed.

## Next Actions
1. Configure a server-side Resend or SendGrid key and verified `EMAIL_FROM`, then verify a real sandbox/approved-recipient send and webhook delivery.
2. Configure the Vercel project with root directory `apps/web`, set `NEXT_PUBLIC_API_BASE_URL` to the public API `/v1` URL, add the custom domain, and set API `APP_URL`/`NEXT_PUBLIC_APP_URL` to that domain.
3. Commit and push the verified changes once outbound GitHub access is available.
4. Add API integration and Playwright E2E coverage for the import and email journeys, plus allow/deny authorization tests.
5. Replace process-local queues with durable jobs before relying on large imports or bulk campaigns across restarts.
6. Add AI rate limits and usage logging; review dependency vulnerabilities.