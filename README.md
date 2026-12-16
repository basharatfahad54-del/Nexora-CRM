# Nexora CRM

> **One Platform. Every Customer. Smarter Sales.**

Nexora CRM is a modern, AI-powered Customer Relationship Management SaaS designed to help sales-driven teams manage leads, relationships, deals, tasks, and performance in one clear, trustworthy workspace.

## Project Status

**Current repository state (verified):**
- Nexora has a runnable Next.js frontend and NestJS backend with PostgreSQL/Prisma.
- Phase 1 auth, CRM entities, tasks, activities, dashboard metrics, basic automation, and AI endpoints have implementation evidence.
- Smart CSV/XLSX import, grounded AI email drafting, consent-aware sending, campaigns, history, suppressions, unsubscribe links, and webhook verification are implemented.
- Advanced reports, inbox sync, segmentation, and integrations remain planned rather than represented by fake production data.
- Real email delivery is disabled until server-side Resend/SendGrid credentials and a verified sender are configured.

## Vision

Build a dependable, modern, extensible CRM that helps businesses manage the full customer lifecycle: capture prospects, qualify leads, build relationships, progress opportunities, close deals, communicate with customers, and understand business performance.

Nexora is designed to be useful before impressive: reliable core CRM workflows first, then sales intelligence, AI, automation, communication, marketing, integrations, and enterprise capabilities in deliberate phases.

## Key Features (Planned by Phase)

### Core CRM (Phase 1 target)
- Secure authentication and role-based access
- User/team management (admin-managed)
- Leads, contacts, and companies management
- Deals and sales pipeline tracking with stage history
- Tasks, follow-ups, and activity timeline
- Dashboard with database-driven metrics
- One safe, duplicate-protected basic sales automation

### Future capabilities (Phases 2–8)
- Sales intelligence (forecasting, scoring, saved views, import/export)
- Nexora AI (grounded summaries, email drafts, insights)
- Automation Studio (visual workflows, execution history)
- Communication Hub (email/calendar/WhatsApp integrations)
- Marketing and customer lifecycle (campaigns, segments, support)
- Customization/integrations (custom fields, APIs, webhooks)
- Enterprise readiness (multi-tenancy, SSO/MFA, billing, audit/compliance)

## Product Modules

| Module | Purpose | Status |
|---|---|---|
| Dashboard | Sales overview, database-backed metrics, and breakdown charts | Partially implemented |
| Leads | Capture and qualify prospects | Implemented |
| Contacts | Manage people records | Implemented |
| Companies | Company records and permission-scoped Customer 360 | Implemented |
| Deals & Pipelines | Track opportunities and stage history | Partially implemented |
| Smart Import | CSV/XLSX mapping, validation, duplicate resolution, and history | Implemented |
| Tasks & Activities | Follow-ups, task status, and activity history | Partially implemented |
| Calendar | Meetings/follow-up scheduling (later) | Planned |
| Notifications | In-app alerts | Planned |
| Reports & Analytics | Performance and pipeline reporting | Planned |
| Nexora AI | Grounded AI summaries, import mapping, and email drafts | Partially implemented |
| Automation Studio | Workflow automation | Partially implemented |
| Communication Hub | Consent-aware email drafting, sending, history, and webhooks | Partially implemented |
| Marketing | Campaign creation, approval, queue, and history | Partially implemented |
| Customer Support | Tickets and customer issues | Planned |
| Team Management | Users, roles, assignments | Partially implemented |
| Settings | Workspace/profile/settings | Planned |
| Integrations | Third-party apps, API, webhooks | Planned |

## Competitor Inspiration (Reference Only)

Nexora learns from established products but must keep original UX, branding, and implementation:
- **HubSpot:** approachable workflows, connected customer experience.
- **Salesforce:** extensibility, permissions, enterprise depth.
- **Pipedrive:** clear pipeline and sales activity focus.
- **Zoho CRM:** broad business functionality.
- **Attio:** modern, flexible data workspace clarity.
- **Freshsales:** AI-assisted sales workflows.

## Technology Stack

### Frontend
- Next.js 14 App Router (React 18, TypeScript)
- Tailwind CSS
- Lucide icons and Nexora design tokens

### Backend
- NestJS (TypeScript)
- REST API + Swagger/OpenAPI

### Database
- PostgreSQL
- Prisma ORM

### AI
- OpenAI API (backend-only integration)

### Testing / Quality
- Jest (unit/integration)
- Playwright (E2E, where appropriate)
- ESLint + Prettier

See [`TECH_STACK.md`](./TECH_STACK.md) for implementation details and planned additions.

## Project Structure

### Current structure
```text
Nexora CRM/
├── AGENTS.md
├── API_DOCUMENTATION.md
├── ARCHITECTURE.md
├── DATABASE.md
├── PRD.md
├── README.md
├── TASKS.md
├── TECH_STACK.md
├── phase.md
├── apps/
│   ├── api/                 # NestJS API and Prisma schema/migrations/seed
│   └── web/                 # Next.js App Router frontend
├── docker-compose.yml       # Local PostgreSQL
├── package.json             # npm workspaces and root commands
└── .env.example             # Safe local configuration template
```

## Installation Requirements

- Node.js 20 or newer and npm
- PostgreSQL 16 locally, or Docker Desktop to run the included compose service
- Git

## Local Development Setup

1. Install packages from the repository root with `npm install`.
2. Start local PostgreSQL with `docker compose up -d postgres`, or use an existing PostgreSQL 16 database.
3. Copy `.env.example` to `apps/api/.env` and set a strong local `AUTH_SECRET` and a valid `DATABASE_URL`. The frontend defaults to `http://localhost:4000/v1`; set `NEXT_PUBLIC_API_BASE_URL` only when using a different API URL.
4. Generate the Prisma client and apply migrations from the repository root:

```powershell
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

5. Start both services together from one terminal:

```powershell
npm run dev
```

`npm run dev` starts the API and frontend as child processes and stops both together with Ctrl+C. On Windows, the previous shell `&` form started the API first and blocked the web app, so use the combined script. You can still start services separately with `npm run dev:api` and `npm run dev:web` in separate terminals.

The API listens on `http://localhost:4000/v1`; Swagger is at `http://localhost:4000/api/docs`. The web app runs at `http://localhost:3000`. Open `http://localhost:3000` and sign in with a seeded account or create a Sales Representative account. Unauthenticated API responses do not force a sign-in modal; use the header's Sign in button to open it.

The development seed creates synthetic, repeatable companies, contacts, leads, deals, tasks, and activities so the dashboard charts and Customer 360 pages have data. Seeded leads and contacts have explicit marketing consent for local email workflow testing. Demo credentials are `admin@nexora.local / Admin@12345` and `rep@nexora.local / Admin@12345`; use them only in a local development database. The seed refuses to run when `NODE_ENV=production`.

The repository-root `demo_company_leads.csv` contains 30 synthetic rows and is not loaded automatically. To import it, sign in or create an account, open **Smart Import**, upload the CSV, choose **Leads**, review the field mapping and duplicate report, then execute the import.

## Environment Configuration

Use [`.env.example`](./.env.example) as the safe template.

- Never commit real secrets.
- Keep frontend and backend secrets separate.
- Never expose `OPENAI_API_KEY` or other server secrets to the browser.
- Use server-side secrets only for DB, auth, AI, email, and integration credentials.

## Database Setup

- **Engine:** PostgreSQL
- **ORM:** Prisma
- **Source of truth:** [`apps/api/prisma/schema.prisma`](./apps/api/prisma/schema.prisma)
- **Migrations:** Prisma migrations committed to source control
- **Seed data:** idempotent, synthetic development/demo data only

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## Prisma Migrations

- Create migrations for every schema change.
- Review migration SQL before applying to shared environments.
- Never edit applied migrations.
- Use expand/contract patterns for breaking schema changes.
- Back up data before destructive production migrations.

## Database Seeding

The seed creates development accounts, a default pipeline, and deterministic sample CRM records. Re-running it does not create duplicate demo records. It is intentionally blocked in production.

No real customer data. No real credentials.

## Frontend Commands

```bash
npm run dev:web
npm run build:web
npm run typecheck --workspace=apps/web
npm run lint --workspace=apps/web
```

## Backend Commands

```bash
npm run dev:api
npm run build:api
npm run typecheck --workspace=apps/api
npm run test:api
```

## Testing Instructions

- API unit tests use Jest: `npm run test:api`.
- TypeScript checks: `npm run typecheck`.
- Production builds: `npm run build`.
- API integration and Playwright E2E coverage are still in progress.

## API Documentation

- API contracts: [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)
- Runtime Swagger/OpenAPI: `http://localhost:4000/api/docs`.
- Rule: implemented endpoints must be documented in Swagger and reflected in `API_DOCUMENTATION.md`.

## Development Phases

The roadmap is defined in [`phase.md`](./phase.md) and tracked in [`TASKS.md`](./TASKS.md).

- **Phase 0:** Discovery and Foundation
- **Phase 1:** Core CRM Engine
- **Phase 2:** Sales Intelligence
- **Phase 3:** Nexora AI
- **Phase 4:** Automation Studio
- **Phase 5:** Communication Hub
- **Phase 6:** Marketing and Customer Lifecycle
- **Phase 7:** Customization and Integrations
- **Phase 8:** Enterprise Readiness

## Verification

Verified locally on 2026-12-16:

- `npm run typecheck` — passed for API and web.
- `npm run build` — passed; Next.js generated 29 routes.
- `npm run test --workspace=@nexora/api` — 10 suites / 35 tests passed.
- `npx prisma migrate status` (from `apps/api`) — database schema up to date.
- `npm run prisma:seed` — 10 companies, 15 contacts, 10 leads, 12 deals, 12 tasks, 7 activities.
- Authenticated API smoke test — health, email status/recipients/generation, campaign create/approve, CSV upload/preview/execute, invalid unsubscribe token, and unsigned webhook behaved as designed.
- Campaign send without a provider key returned a safe configuration error; no fake delivery was recorded.

## Deployment

The intended frontend deployment is Vercel, frontend-only:

1. Set the Vercel project root directory to `apps/web`. `apps/web/vercel.json` uses the Next.js preset with `npm run build` and output `.next`; it does not build the NestJS API.
2. Deploy the NestJS API separately. To keep cookie authentication same-origin, set Vercel's server-side `API_PROXY_TARGET` to the API's public `/v1` URL. The rewrite in `apps/web/next.config.mjs` forwards `/_backend/v1` requests to the API, and the frontend automatically uses that proxy unless `NEXT_PUBLIC_API_BASE_URL` is explicitly set. The frontend's localhost API fallback is development-only; production builds show an explicit configuration error if neither API setting is configured.
3. Configure the API host with a valid PostgreSQL `DATABASE_URL` (not a Neon CLI command), `AUTH_SECRET`, and `CORS_ORIGIN` set to the frontend's exact origin.
4. Set `NEXT_PUBLIC_APP_URL` to the custom domain after it is assigned.
5. On the API server, set `APP_URL` to the same custom domain so unsubscribe links resolve on the public frontend.
6. Configure `EMAIL_PROVIDER`, the matching provider key, `EMAIL_FROM`, `EMAIL_UNSUBSCRIBE_SECRET`, and optionally `RESEND_WEBHOOK_SECRET` and `EMAIL_RATE_LIMIT_PER_MINUTE`. Never put provider keys in `NEXT_PUBLIC_*` frontend variables.

Deployment is not yet claimed: GitHub push and Vercel login/deploy were blocked by outbound network timeouts in the verification environment, and the custom domain and final public API URL were not provided.

## Security Considerations

- Backend-enforced authentication and authorization on every protected endpoint.
- Password hashing with a modern algorithm (e.g., Argon2/bcrypt; finalized in Phase 0).
- Input validation on all API boundaries.
- No secrets in source control; use `.env` locally and secret managers in deployment.
- Rate limiting on sensitive endpoints (email queue implemented; auth/password reset/AI controls remain planned).
- Secure cookie/token handling and CSRF considerations per auth strategy.
- Least-privilege integration access.
- Auditability for sensitive operations (especially automations/integrations/admin actions).
- Synthetic data only in development.

## Contribution Guidelines

1. Read `AGENTS.md`, `phase.md`, and relevant docs before changing code.
2. Create a focused branch for the work.
3. Keep changes small and end-to-end.
4. Do not commit secrets or real customer data.
5. Add/update tests for behavior changes.
6. Update documentation when contracts/architecture change.
7. Use clear commit messages and PR descriptions.
8. Do not mark roadmap items complete without verification.

## Future Roadmap

See [`phase.md`](./phase.md) and [`TASKS.md`](./TASKS.md) for the roadmap. Phase 1 is implemented, with Customer 360, smart import, grounded email, and campaign workflows verified; integration/API/E2E acceptance criteria remain open.

## Related Documents

- [`phase.md`](./phase.md) — Product vision and phase roadmap (primary baseline)
- [`AGENTS.md`](./AGENTS.md) — AI/development operating rules and UI/UX system
- [`PRD.md`](./PRD.md) — Product requirements
- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — System architecture
- [`TECH_STACK.md`](./TECH_STACK.md) — Technology decisions
- [`DATABASE.md`](./DATABASE.md) — Data model
- [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md) — API contracts
- [`TASKS.md`](./TASKS.md) — Execution checklist
- [`.env.example`](./.env.example) — Safe environment template
