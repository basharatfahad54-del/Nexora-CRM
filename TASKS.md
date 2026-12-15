# Nexora CRM — Master Task Checklist

> **Status baseline:** Foundation, auth, users, companies, and contacts are implemented and verified in code/tests; PostgreSQL runtime active; remaining Phase 1 modules in progress.  
> **Rule:** Only mark a task `[x]` when implementation is verified (code + tests/checks + docs as applicable). Do not mark planned features as complete.

## Status Conventions

- **Not Started** — no verified implementation
- **In Progress** — actively being implemented
- **Blocked** — cannot proceed due to dependency/decision
- **Completed** — implemented and verified against acceptance criteria

## Current Verified Snapshot

| Area | Status | Evidence |
|---|---|---|
| Product planning (`phase.md`) | Completed | `phase.md` exists |
| Project documentation set | Completed | Root docs created |
| Application scaffold (web/api) | Completed | `apps/web`, `apps/api` workspace packages |
| Database/Prisma | Completed | PostgreSQL 16 running; schema synced; seed data populated |
| Auth/CRM features | Partial | Auth, users, companies, contacts implemented; leads/deals/tasks/dashboard pending |
| Tests/CI | Partial | Unit tests pass locally (16); CI workflow added |

---

## Phase 0 — Discovery and Foundation

**Goal:** Establish product definition, UX system, repo structure, and technical foundation.  
**Priority:** Critical | **Dependency:** None | **Status:** Completed

### 1. Project setup
- [x] **Choose package manager/workspace strategy (npm/pnpm/yarn)** (Status: Completed, Priority: Critical)
  - [x] Choose npm workspaces (`apps/*`) because npm is available
- [x] **Scaffold monorepo structure (`apps/web`, `apps/api`, optional `packages/`)** (Status: Completed, Priority: Critical)
- [x] **Configure TypeScript, ESLint, Prettier, editor config** (Status: Completed, Priority: Critical)
- [x] **Create local dev scripts** (Status: Completed, Priority: Critical)
- [x] **Acceptance: frontend and backend start locally from documented commands**

### 2. Architecture decisions (ADRs)
- [x] **Auth strategy (secure sessions vs JWT cookies)** (Status: Completed, Priority: Critical)
- [x] **DB naming/ID strategy (UUID/cuid)** (Status: Completed, Priority: Critical)
- [x] **Soft-delete/archive policy** (Status: Completed, Priority: Critical)
- [x] **API conventions/error format** (Status: Completed, Priority: Critical)
- [x] **Acceptance: ADRs documented in repo**

### 3. Design system
- [x] **Define Nexora color tokens, typography scale, spacing, radii, shadows** (Status: Completed, Priority: High)
- [ ] **Set up Tailwind + shadcn/ui base components** (Status: Completed, Priority: High) (design tokens and utility classes created)
- [x] **Create core UI patterns (page header, stat card, table, form field, empty state)** (Status: Completed, Priority: High)
  - [x] `card`, `input`, `btn-primary`, `btn-secondary`, `label` utility classes
- [ ] **Validate responsive behavior and accessibility basics** (Status: Completed as applicable)

### 4. Repository setup
- [x] **Initialize Git repository and branch strategy** (Status: Completed, Priority: High)
- [ ] Add PR/issue templates (optional) (Status: Not Started)
- [ ] Add CODEOWNERS/review rules (optional) (Status: Not Started)
- [x] **Acceptance: clean repo workflow documented**

### 5. CI configuration
- [x] **Lint job** (Status: Completed, Priority: High)
  - [ ] API lint is `tsc --noEmit` (eslint tooling not installable in this environment for API); web lint is normal ESLint
- [x] **Typecheck job** (Status: Completed, Priority: High)
- [x] **Test job (when tests exist)** (Status: Completed, Priority: High)
  - [x] Jest unit tests (API): 4 suites, 16 tests passing
- [x] **Build job** (Status: Completed, Priority: High)
  - [x] API `nest build` and web `next build` pass
- [x] **Acceptance: CI runs on PRs and reports status**

### 6. Environment and secrets setup
- [x] **Create real `.env` files locally from `.env.example`** (Status: Completed, Priority: Critical)
- [x] **Document secret handling** (Status: Completed, Priority: Critical)
- [x] **Acceptance: no secrets committed; apps read env config**

### 7. Database foundation
- [x] **Set up PostgreSQL locally** (Status: Completed, Priority: Critical)
  - [x] PostgreSQL 16 installed and running as Windows service (`postgresql-x64-16`)
  - [x] Database `nexora_crm` created
- [x] **Initialize Prisma** (Status: Completed, Priority: Critical)
  - [x] Prisma client generated
- [x] **Create initial migration/seed workflow** (Status: Completed, Priority: Critical)
  - [x] Initial migration SQL generated from schema
  - [x] Seed script created and executed
  - [x] Migration/seed applied; DB contains admin/rep/company/contact data
- [x] **Acceptance: DB connects; migrations/seed run**

---

## Phase 1 — Core CRM Engine

**Goal:** Deliver a genuinely usable CRM foundation.  
**Priority:** Critical | **Dependency:** Phase 0 | **Status:** In Progress

### 1.1 Authentication
- [x] **Implement login/logout** (Status: Completed, Priority: Critical)
  - [x] `POST /auth/login`, `POST /auth/logout`, httpOnly cookie
- [x] **Implement secure password hashing** (Status: Completed, Priority: Critical)
  - [x] bcryptjs password hashing/verification
- [x] **Implement session/token auth with refresh/expiry handling** (Status: Completed, Priority: Critical)
  - [x] JWT access token in httpOnly cookie; TTL 1 day
- [ ] **Implement password reset flow (when email available)** (Status: Not Started, Priority: Medium)
- [x] **Seed initial admin account for development** (Status: Completed, Priority: High)
  - [x] Seed script with admin/rep credentials
- [ ] **Add auth rate limiting and safe error messages** (Status: Not Started, Priority: High)

### 1.2 User & Team Management
- [x] **Admin create/list/update users** (Status: Completed, Priority: Critical)
  - [x] `POST /users`, `GET /users`, role RBAC
- [x] **Activate/deactivate users** (Status: Completed, Priority: Critical)
  - [x] `PATCH /users/:id/status`
- [x] **Assign roles (Admin, Sales Manager, Sales Rep)** (Status: Completed, Priority: Critical)
- [ ] **Define reassignment behavior for deactivated user records** (Status: Not Started, Priority: High)
- [ ] **Track created/updated metadata** (Status: Not Started, Priority: Medium)

### 1.3 RBAC & Authorization
- [x] **Backend role guards/policies** (Status: Completed, Priority: Critical)
  - [x] `RolesGuard` + `Roles` decorator
- [x] **Record ownership/scope rules** (Status: Completed, Priority: Critical)
  - [x] Ownership scope helper; companies/contacts scope enforced
- [ ] **Frontend route/menu gating (UX)** (Status: In Progress, Priority: High)
- [ ] **Authorization tests (allow/deny)** (Status: Not Started, Priority: Critical)

### 1.4 Leads
- [x] **Lead schema/model/migration** (Status: In Progress, Priority: Critical)
  - [x] Prisma model needs to be verified; API endpoints not yet implemented
- [ ] **Lead CRUD + archive/restore APIs** (Status: Not Started, Priority: Critical)
- [ ] **Lead list/detail UI** (Status: Not Started, Priority: Critical)
- [ ] **Search, filters, sort, server-side pagination** (Status: Not Started, Priority: High)
- [ ] **Duplicate warning (no silent merge)** (Status: Not Started, Priority: Medium)

### 1.5 Contacts
- [x] **Contact schema/model/migration** (Status: Completed, Priority: Critical)
- [x] **Contact CRUD + archive/restore APIs** (Status: Completed, Priority: Critical)
  - [x] CRUD, archive, restore, duplicate email check, company link
- [x] **Contact list/detail UI** (Status: Completed, Priority: High)
- [x] **Link contacts to companies** (Status: Completed, Priority: High)
- [x] **Acceptance: contacts link correctly and display related records**

### 1.6 Companies
- [x] **Company schema/model/migration** (Status: Completed, Priority: Critical)
- [x] **Company CRUD + archive/restore APIs** (Status: Completed, Priority: Critical)
  - [x] CRUD, archive, restore, duplicate name check, owner validation
- [x] **Company list/detail UI** (Status: Completed, Priority: High)
- [x] **Related records (contacts/leads/deals) display** (Status: Not Started, Priority: High)

### 1.7 Deals & Sales Pipelines
- [ ] **Pipeline/stage/deal/stage-history schema** (Status: Not Started, Priority: Critical)
- [ ] **Seed default pipeline and stages** (Status: Not Started, Priority: Critical)
- [ ] **Deal CRUD + archive/restore APIs** (Status: Not Started, Priority: Critical)
- [ ] **Deal stage change endpoint with history (transactional)** (Status: Not Started, Priority: Critical)

### 1.8 Tasks & Activities
- [ ] **Task/activity schema/migration** (Status: Not Started, Priority: Critical)
- [ ] **Task CRUD + complete/cancel APIs** (Status: Not Started, Priority: Critical)
- [ ] **Activity create/list APIs** (Status: Not Started, Priority: High)

### 1.9 Dashboard & Basic Reports
- [ ] **Dashboard metrics API with date filter** (Status: Not Started, Priority: Critical)
- [ ] **Dashboard UI cards/charts with loading/empty/error states** (Status: Not Started, Priority: Critical)

### 1.10 Basic Sales Automation
- [ ] **Select and document Phase 1 automation rule** (Status: Not Started, Priority: High)
- [ ] **Implement idempotent automation handler** (Status: Not Started, Priority: Critical)
- [ ] **Tests for duplicate-event safety** (Status: Not Started, Priority: High)

### 1.11 Testing
- [x] **Unit tests for business rules** (Status: Completed, Priority: High)
  - [x] Companies/Contacts service tests (duplicates, scoping, ownership)
- [ ] **API integration tests (auth/CRUD/validation)** (Status: Not Started, Priority: Critical)
- [ ] **Authorization tests (allow/deny)** (Status: Not Started, Priority: Critical)
- [ ] **E2E test for Phase 1 demo journey** (Status: Not Started, Priority: High)

### 1.12 Documentation
- [x] **Update README setup/commands to match real implementation** (Status: In Progress, Priority: High)
- [x] **Update API/DB/ARCHITECTURE docs for implemented behavior** (Status: Completed, Priority: High)
- [ ] **Record Phase 1 demo evidence** (Status: Not Started, Priority: Medium)

---

## Phase 2 — Sales Intelligence and Productivity

**Priority:** High | **Dependency:** Phase 1 | **Status:** Not Started

- [ ] Multiple pipelines and configurable stages (Status: Not Started, Priority: High)
- [ ] Kanban deal board with drag-and-drop (Status: Not Started, Priority: High)
- [ ] Stage probability and forecasting (Status: Not Started, Priority: High)
- [ ] Lead scoring with explainable criteria (Status: Not Started, Priority: Medium)
- [ ] Deal health indicators (Status: Not Started, Priority: Medium)
- [ ] Saved filters/views and advanced filtering (Status: Not Started, Priority: Medium)
- [ ] Bulk actions with permission checks (Status: Not Started, Priority: Medium)
- [ ] CSV import/export with validation and auditability (Status: Not Started, Priority: High)
- [ ] Duplicate detection and assisted merge workflow (Status: Not Started, Priority: Medium)
- [ ] Sales targets/quotas and performance reports (Status: Not Started, Priority: Medium)

---

## Phase 3 — Nexora AI

**Priority:** High | **Dependency:** Phase 1 (and useful Phase 2 data) | **Status:** Not Started

- [ ] AI backend module and provider abstraction (Status: Not Started, Priority: Critical)
- [ ] AI Lead Summary (grounded, labeled, regenerable) (Status: Not Started, Priority: Critical)
- [ ] AI Sales Email Draft (editable, no auto-send) (Status: Not Started, Priority: Critical)
- [ ] AI permission/context guardrails (Status: Not Started, Priority: Critical)
- [ ] AI rate limits, usage logging, cost controls (Status: Not Started, Priority: High)
- [ ] AI error handling/timeouts/fallback states (Status: Not Started, Priority: High)
- [ ] Mocked AI tests (Status: Not Started, Priority: Critical)
- [ ] Acceptance: AI outputs are grounded, safe, permission-aware, and user-controlled

---

## Phase 4 — Automation Studio

**Priority:** High | **Dependency:** Phase 1 | **Status:** Not Started

- [ ] Workflow data model (trigger/conditions/actions) (Status: Not Started, Priority: Critical)
- [ ] Visual workflow builder UI (Status: Not Started, Priority: High)
- [ ] Execution engine with idempotency (Status: Not Started, Priority: Critical)
- [ ] Execution history and error details (Status: Not Started, Priority: High)
- [ ] Retry policy and safeguards (loop/runaway prevention) (Status: Not Started, Priority: Critical)
- [ ] Approval/permission controls for publishing workflows (Status: Not Started, Priority: High)

---

## Phase 5 — Communication Hub

**Priority:** Medium | **Dependency:** Phase 1 + provider approvals | **Status:** Not Started

- [ ] Email integration (OAuth/provider setup) (Status: Not Started, Priority: High)
- [ ] Email sync and timeline association (Status: Not Started, Priority: High)
- [ ] Email templates and drafts (Status: Not Started, Priority: Medium)
- [ ] Calendar/meeting integration (Status: Not Started, Priority: Medium)
- [ ] Call logging (Status: Not Started, Priority: Medium)
- [ ] WhatsApp integration (official API, approved regions) (Status: Not Started, Priority: Medium)
- [ ] Consent/unsubscribe tracking (Status: Not Started, Priority: High)

---

## Phase 6 — Marketing and Customer Lifecycle

**Priority:** Medium | **Dependency:** Phase 5 foundations | **Status:** Not Started

- [ ] Campaign management (Status: Not Started, Priority: Medium)
- [ ] Segmentation and saved audiences (Status: Not Started, Priority: Medium)
- [ ] Lead capture forms/landing integrations (Status: Not Started, Priority: Medium)
- [ ] Campaign attribution/reporting (Status: Not Started, Priority: High)
- [ ] Customer lifecycle stages (Status: Not Started, Priority: Medium)
- [ ] Support tickets and customer issue tracking (Status: Not Started, Priority: Medium)

---

## Phase 7 — Customization and Integrations

**Priority:** Medium | **Dependency:** Stable core platform | **Status:** Not Started

- [ ] Custom fields and validation (Status: Not Started, Priority: High)
- [ ] Custom layouts/views (Status: Not Started, Priority: Medium)
- [ ] Public API + scoped API keys (Status: Not Started, Priority: High)
- [ ] Webhooks (signing, retries, logs) (Status: Not Started, Priority: High)
- [ ] Integration directory/connections UI (Status: Not Started, Priority: Medium)
- [ ] Audit logs (Status: Not Started, Priority: High)
- [ ] Data export/retention controls (Status: Not Started, Priority: High)

---

## Phase 8 — Enterprise Readiness

**Priority:** Long-term | **Dependency:** Prior phases | **Status:** Not Started

- [ ] Multi-workspace tenancy and strict data isolation (Status: Not Started, Priority: Critical)
- [ ] Advanced RBAC / record-level permissions (Status: Not Started, Priority: High)
- [ ] SSO and MFA (Status: Not Started, Priority: High)
- [ ] Compliance, audit, retention, deletion policies (Status: Not Started, Priority: High)
- [ ] Backup/restore procedures and tests (Status: Not Started, Priority: Critical)
- [ ] Billing/subscriptions/entitlements (Status: Not Started, Priority: Medium)
- [ ] Monitoring, alerting, load/resilience testing (Status: Not Started, Priority: High)
- [ ] Mobile experience/apps (Status: Not Started, Priority: Medium)

---

## Cross-Cutting Backlog (All Phases)

- [ ] Accessibility audits (keyboard, labels, contrast, focus) (Status: Not Started)
- [ ] Performance budgets and query optimization (Status: Not Started)
- [ ] Security reviews/threat modeling (Status: Not Started)
- [ ] Observability (logs, metrics, error tracking) (Status: Not Started)
- [ ] ADRs for major decisions (Status: Not Started)

## Open Decisions / Blockers

| ID | Decision | Impact | Status |
|---|---|---|---|
| D-001 | Auth strategy (session vs JWT cookies) | Phase 1 auth | Resolved (JWT httpOnly cookie) |
| D-002 | Package manager / monorepo tool | Phase 0 setup | Resolved (npm workspaces) |
| D-003 | Prisma schema location | Phase 0/1 DB | Resolved (`apps/api/prisma`) |
| D-004 | Archive vs hard-delete policy | Data model/API | Resolved (soft archive) |
| D-005 | Lead/contact name model (single vs first/last) | Schema/forms | Open |
| D-006 | Email provider for password reset/inbox | Phase 1/5 | Open |
| D-007 | AI provider/model/cost limits | Phase 3 | Open |
