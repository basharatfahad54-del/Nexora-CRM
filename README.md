# Nexora CRM

> **One Platform. Every Customer. Smarter Sales.**

Nexora CRM is a modern, AI-powered Customer Relationship Management SaaS designed to help sales-driven teams manage leads, relationships, deals, tasks, and performance in one clear, trustworthy workspace.

## Project Status

**Current repository state (verified):** planning/documentation baseline.
- The repository currently contains the product planning document (`phase.md`) and project documentation.
- **No application source code, package manifests, database schema, or migrations are implemented yet.**
- Features described below are the product vision/roadmap unless explicitly marked as implemented.

This README distinguishes **current state** from **planned implementation**.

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
| Dashboard | Sales overview and key metrics | Planned |
| Leads | Capture and qualify prospects | Planned |
| Contacts | Manage people records | Planned |
| Companies | Manage account/company records | Planned |
| Deals & Pipelines | Track opportunities and stages | Planned |
| Tasks & Activities | Follow-ups and activity history | Planned |
| Calendar | Meetings/follow-up scheduling (later) | Planned |
| Notifications | In-app alerts | Planned |
| Reports & Analytics | Performance and pipeline reporting | Planned |
| Nexora AI | Grounded AI assistance | Planned |
| Automation Studio | Workflow automation | Planned |
| Communication Hub | Email/WhatsApp/call/meeting context | Planned |
| Marketing | Campaigns and lifecycle | Planned |
| Customer Support | Tickets and customer issues | Planned |
| Team Management | Users, roles, assignments | Planned |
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

## Technology Stack (Recommended / Planned)

> The stack below is the recommended baseline from `phase.md` and project standards. It will be finalized during Phase 0 and recorded in ADRs.

### Frontend
- Next.js (React, TypeScript)
- Tailwind CSS
- shadcn/ui + Lucide icons
- React Hook Form + Zod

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

See [`TECH_STACK.md`](./TECH_STACK.md) for details.

## Project Structure

### Current structure (actual)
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
├── .env.example
└── .gitignore
```

### Planned structure (after Phase 0 scaffolding)
```text
Nexora CRM/
├── apps/
│   ├── web/                 # Next.js frontend
│   └── api/                 # NestJS backend
├── packages/                # Optional shared packages (types/config/ui) when needed
├── prisma/                  # Prisma schema/migrations/seed (location finalized in Phase 0)
├── docs/                    # Optional supplementary docs/ADRs
├── .github/workflows/       # CI
├── phase.md
├── AGENTS.md
├── README.md
├── PRD.md
├── ARCHITECTURE.md
├── TECH_STACK.md
├── DATABASE.md
├── API_DOCUMENTATION.md
├── TASKS.md
├── .env.example
└── .gitignore
```

## Installation Requirements

### Current (documentation-only repository)
- A Markdown viewer/editor (VS Code recommended)
- Git (optional, for version control)

### Planned (once application is scaffolded)
- Node.js LTS (version to be pinned in Phase 0)
- npm/pnpm/yarn (package manager to be selected in Phase 0)
- PostgreSQL (local or Docker)
- Git

## Local Development Setup

### Current state
There is no runnable application yet. To review the product baseline:
1. Open `phase.md` for the product vision and phased roadmap.
2. Open `AGENTS.md` for AI/development rules and UI/UX standards.
3. Open `PRD.md`, `ARCHITECTURE.md`, `DATABASE.md`, and `API_DOCUMENTATION.md` for the planned system design.

### Planned setup (after scaffolding)
The commands below are **expected standard commands**; they will be confirmed/updated when `package.json` scripts are created.

```bash
# 1. Clone repository
git clone <repository-url>
cd "Nexora CRM"

# 2. Install dependencies (command depends on chosen package manager)
# npm install
# pnpm install

# 3. Configure environment files
# Copy values from .env.example into:
# - apps/web/.env.local
# - apps/api/.env

# 4. Start PostgreSQL (local install or Docker - to be documented)

# 5. Run Prisma migrations (from API/prisma project location)
# npx prisma migrate dev

# 6. Seed development data
# npx prisma db seed

# 7. Start backend and frontend
# npm run dev --workspace=apps/api
# npm run dev --workspace=apps/web
```

## Environment Configuration

Use [`.env.example`](./.env.example) as the safe template.

- Never commit real secrets.
- Keep frontend and backend secrets separate.
- Never expose `OPENAI_API_KEY` or other server secrets to the browser.
- Use server-side secrets only for DB, auth, AI, email, and integration credentials.

## Database Setup (Planned)

- **Engine:** PostgreSQL
- **ORM:** Prisma
- **Source of truth:** `prisma/schema.prisma` (once created)
- **Migrations:** Prisma migrations committed to source control
- **Seed data:** synthetic development/demo data only

Planned workflow (after scaffolding):
```bash
# Generate Prisma client
# npx prisma generate

# Create/apply development migration
# npx prisma migrate dev --name <migration_name>

# Apply migrations in CI/production
# npx prisma migrate deploy

# Seed database
# npx prisma db seed
```

## Prisma Migrations (Planned)

- Create migrations for every schema change.
- Review migration SQL before applying to shared environments.
- Never edit applied migrations.
- Use expand/contract patterns for breaking schema changes.
- Back up data before destructive production migrations.

## Database Seeding (Planned)

Seed data should include only synthetic records for local development/testing:
- Admin user
- Sales manager / sales representative users
- Sample companies, contacts, leads
- Sample pipelines/stages/deals
- Sample tasks/activities

No real customer data. No real credentials.

## Frontend Commands (Planned)

These commands do not exist yet. After scaffolding (`apps/web/package.json`), expected commands include:

```bash
# npm run dev          # Start Next.js dev server
# npm run build        # Production build
# npm run start        # Start production server
# npm run lint         # Lint frontend
# npm run typecheck    # TypeScript checks
# npm run test         # Frontend tests (when configured)
```

## Backend Commands (Planned)

These commands do not exist yet. After scaffolding (`apps/api/package.json`), expected commands include:

```bash
# npm run start:dev    # Start NestJS in watch mode
# npm run build        # Build backend
# npm run start        # Start built backend
# npm run lint         # Lint backend
# npm run typecheck    # TypeScript checks
# npm run test         # Unit tests
# npm run test:integration # API integration tests (when configured)
```

## Testing Instructions

### Current state
No automated tests exist yet (no application code).

### Planned testing
- **Unit tests:** Jest for business rules/services/utilities.
- **API integration tests:** endpoint validation, auth, RBAC, DB behavior.
- **E2E tests:** Playwright for critical workflows (e.g., Phase 1 demo journey).
- **Quality checks:** lint, typecheck, formatting.

When tests are added, this section will be updated with exact commands that match the repository.

## API Documentation

- Planned API design: [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md)
- Planned runtime API docs (when backend exists): Swagger/OpenAPI at `/api/docs` (or configured path).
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

## Security Considerations

- Backend-enforced authentication and authorization on every protected endpoint.
- Password hashing with a modern algorithm (e.g., Argon2/bcrypt; finalized in Phase 0).
- Input validation on all API boundaries.
- No secrets in source control; use `.env` locally and secret managers in deployment.
- Rate limiting on sensitive endpoints (auth, password reset, AI).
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

See [`phase.md`](./phase.md) for the full roadmap and acceptance criteria. Near-term priority is **Phase 0 (foundation)** followed by **Phase 1 (Core CRM Engine)**.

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
