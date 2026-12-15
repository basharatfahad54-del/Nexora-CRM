# Nexora CRM — Master Task Checklist

> **Status baseline:** Foundation, auth, users, companies, and contacts are implemented and verified in code/tests; the rest is not started.  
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
| Database/Prisma | Partial | Schema + initial migration generated; DB runtime unavailable |
| Auth/CRM features | Partial | Auth, users, companies, contacts implemented; leads/deals/tasks/dashboard pending |
| Tests/CI | Partial | Unit tests pass locally (16); CI workflow added |

---

## Phase 0 — Discovery and Foundation

**Goal:** Establish product definition, UX system, repo structure, and technical foundation.  
**Priority:** Critical | **Dependency:** None | **Status:** In Progress

### 1. Project setup
- [x] **Choose package manager/workspace strategy (npm/pnpm/yarn)** (Status: Completed, Priority: Critical)
  - [x] Choose npm workspaces (`apps/*`) because npm is available
- [x] **Scaffold monorepo structure (`apps/web`, `apps/api`, optional `packages/`)** (Status: Completed, Priority: Critical)
- [ ] **Configure TypeScript, ESLint, Prettier, editor config** (Status: In Progress, Priority: Critical)
- [x] **Create local dev scripts** (Status: Completed, Priority: Critical)
- [ ] **Acceptance: frontend and backend start locally from documented commands**

### 2. Architecture decisions (ADRs)
- [x] **Auth strategy (secure sessions vs JWT cookies)** (Status: Completed, Priority: Critical)
- [x] **DB naming/ID strategy (UUID/cuid)** (Status: Completed, Priority: Critical)
- [x] **Soft-delete/archive policy** (Status: Completed, Priority: Critical)
- [ ] **API conventions/error format** (Status: In Progress, Priority: Critical)
- [ ] **Acceptance: ADRs documented in repo**

### 3. Design system
- [x] **Define Nexora color tokens, typography scale, spacing, radii, shadows** (Status: Completed, Priority: High)
- [ ] **Set up Tailwind + shadcn/ui base components** (Status: Not Started)
- [x] **Create core UI patterns (page header, stat card, table, form field, empty state)** (Status: In Progress, Priority: High)
  - [x] `card`, `input`, `btn-primary`, `btn-secondary`, `label` utility classes
- [ ] **Validate responsive behavior and accessibility basics** (Status: Not Started)

### 4. Repository setup
- [x] **Initialize Git repository and branch strategy** (Status: Completed, Priority: High)
- [ ] Add PR/issue templates (optional) (Status: Not Started)
- [ ] Add CODEOWNERS/review rules (optional) (Status: Not Started)
- [ ] **Acceptance: clean repo workflow documented**

### 5. CI configuration
- [ ] **Lint job** (Status: In Progress, Priority: High)
  - [ ] API lint is currently `tsc --noEmit` (eslint tooling not installable in this environment)
  - [ ] Web lint is normal ESLint
- [x] **Typecheck job** (Status: Completed, Priority: High)
- [x] **Test job (when tests exist)** (Status: Completed, Priority: High)
- [x] **Build job** (Status: Completed, Priority: High)
- [ ] **Acceptance: CI runs on PRs and reports status**

### 6. Environment and secrets setup
- [x] **Create real `.env` files locally from `.env.example`** (Status: Completed, Priority: Critical)
- [x] **Document secret handling** (Status: Completed, Priority: Critical)
- [ ] **Acceptance: no secrets committed; apps read env config**

### 7. Database foundation
- [ ] **Set up PostgreSQL locally** (Status: Blocked, Priority: Critical)
- [x] **Initialize Prisma** (Status: Completed, Priority: Critical)
- [x] **Create initial migration/seed workflow** (Status: Partial, Priority: Critical)
  - [x] Initial migration SQL generated from schema
  - [x] Seed script created
  - [ ] Migration/seed not applied (no DB runtime)
- [ ] **Acceptance: DB connects; migrations/seed run**

---

## Phase 1 — Core CRM Engine

**Goal:** Deliver a genuinely usable CRM foundation.  
**Priority:** Critical | **Dependency:** Phase 0 | **Status:** In Progress

### 1.1 Authentication
- [x] **Implement login/logout** (Status: Completed, Priority: Critical)
  - [x] `POST /auth/login`, `POST /auth/logout`, httpOnly cookie
- [x] **Implement secure password hashing** (Status: Completed, Priority: Critical)
  - [x] bcryptjs password hashing/verification
- [ ] **Implement session/token auth with refresh/expiry handling** (Status: In Progress, Priority: Critical)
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
- [x] **Record ownership/scope rules** (Status: Partial, Priority: Critical)
  - [x] Ownership scope helper; companies/contacts scope enforced
- [ ] **Frontend route/menu gating (UX)** (Status: Not Started, Priority: High)
- [ ] **Authorization tests (allow/deny)** (Status: Not Started, Priority: Critical)

### 1.4 Leads
- [ ] **Lead schema/model/migration** (Status: Not Started, Priority: Critical)
- [ ] **Lead CRUD + archive/restore APIs** (Status: Not Started, Priority: Critical)
- [ ] **Lead list/detail UI** (Status: Not Started, Priority: Critical)
- [ ] **Search, filters, sort, server-side pagination** (Status: Not Started, Priority: High)

### 1.5 Contacts
- [x] **Contact schema/model/migration** (Status: Completed, Priority: Critical)
- [x] **Contact CRUD + archive/restore APIs** (Status: Completed, Priority: Critical)
  - [x] CRUD, archive, restore, duplicate email check, company link
- [x] **Contact list/detail UI** (Status: Completed, Priority: High)
- [x] **Link contacts to companies** (Status: Completed, Priority: High)
- [ ] **Acceptance: contacts link correctly and display related records**

### 1.6 Companies
- [x] **Company schema/model/migration** (Status: Completed, Priority: Critical)
- [x] **Company CRUD + archive/restore APIs** (Status: Completed, Priority: Critical)
- [x] **Company list/detail UI** (Status: Completed, Priority: High)
- [ ] **Related records (contacts/leads/deals) display** (Status: Not Started, Priority: High)

### 1.7 Deals & Sales Pipelines
- [ ] **Pipeline/stage/deal/stage-history schema** (Status: Not Started, Priority: Critical)
- [ ] **Seed default pipeline and stages** (Status: Blocked, Priority: Critical)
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
- [x] **Unit tests for business rules** (Status: Partial, Priority: High)
  - [x] Companies/Contacts service tests (duplicates, scoping, ownership)
- [ ] **API integration tests (auth/CRUD/validation)** (Status: Not Started, Priority: Critical)
- [ ] **Authorization tests (allow/deny)** (Status: Not Started, Priority: Critical)
- [ ] **E2E test for Phase 1 demo journey** (Status: Not Started, Priority: High)

### 1.12 Documentation
- [ ] **Update README setup/commands to match real implementation** (Status: In Progress, Priority: High)
- [x] **Update API/DB/ARCHITECTURE docs for implemented behavior** (Status: Completed, Priority: High)
- [ ] **Record Phase 1 demo evidence** (Status: Not Started, Priority: Medium)

---

## Phase 2 — Sales Intelligence and Productivity

**Priority:** High | **Dependency:** Phase 1 | **Status:** Not Started

- [ ] Multiple pipelines and configurable stages
- [ ] Kanban deal board with drag-and-drop
- [ ] Stage probability and forecasting
- [ ] Lead scoring with explainable criteria
- [ ] Deal health indicators
- [ ] Saved filters/views and advanced filtering
- [ ] Bulk actions with permission checks
- [ ] CSV import/export with validation and auditability
- [ ] Duplicate detection and assisted merge workflow
- [ ] Sales targets/quotas and performance reports

---

## Phase 3 — Nexora AI

**Priority:** High | **Dependency:** Phase 1 (and useful Phase 2 data) | **Status:** Not Started

- [ ] AI backend module and provider abstraction
- [ ] AI Lead Summary (grounded, labeled, regenerable)
- [ ] AI Sales Email Draft (editable, no auto-send)
- [ ] AI permission/context guardrails
- [ ] AI rate limits, usage logging, cost controls
- [ ] AI error handling/timeouts/fallback states
- [ ] Mocked AI tests

---

## Phase 4 — Automation Studio

**Priority:** High | **Dependency:** Phase 1 | **Status:** Not Started

- [ ] Workflow data model (trigger/conditions/actions)
- [ ] Visual workflow builder UI
- [ ] Execution engine with idempotency
- [ ] Execution history and error details
- [ ] Retry policy and safeguards (loop/runaway prevention)
- [ ] Approval/permission controls for publishing workflows

---

## Phase 5 — Communication Hub

**Priority:** Medium | **Dependency:** Phase 1 + provider approvals | **Status:** Not Started

- [ ] Email integration (OAuth/provider setup)
- [ ] Email sync and timeline association
- [ ] Email templates and drafts
- [ ] Calendar/meeting integration
- [ ] Call logging
- [ ] WhatsApp integration (official API, approved regions)
- [ ] Consent/unsubscribe tracking

---

## Phase 6 — Marketing and Customer Lifecycle

**Priority:** Medium | **Dependency:** Phase 5 foundations | **Status:** Not Started

- [ ] Campaign management
- [ ] Segmentation and saved audiences
- [ ] Lead capture forms/landing integrations
- [ ] Campaign attribution/reporting
- [ ] Customer lifecycle stages
- [ ] Support tickets and customer issue tracking

---

## Phase 7 — Customization and Integrations

**Priority:** Medium | **Dependency:** Stable core platform | **Status:** Not Started

- [ ] Custom fields and validation
- [ ] Custom layouts/views
- [ ] Public API + scoped API keys
- [ ] Webhooks (signing, retries, logs)
- [ ] Integration directory/connections UI
- [ ] Audit logs
- [ ] Data export/retention controls

---

## Phase 8 — Enterprise Readiness

**Priority:** Long-term | **Dependency:** Prior phases | **Status:** Not Started

- [ ] Multi-workspace tenancy and strict data isolation
- [ ] Advanced RBAC / record-level permissions
- [ ] SSO and MFA
- [ ] Compliance, audit, retention, deletion policies
- [ ] Backup/restore procedures and tests
- [ ] Billing/subscriptions/entitlements
- [ ] Monitoring, alerting, load/resilience testing
- [ ] Mobile experience/apps

---

## Cross-Cutting Backlog (All Phases)

- [ ] Accessibility audits (keyboard, labels, contrast, focus)
- [ ] Performance budgets and query optimization
- [ ] Security reviews/threat modeling
- [ ] Observability (logs, metrics, error tracking)
- [ ] ADRs for major decisions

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
