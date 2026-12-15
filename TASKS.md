# Nexora CRM — Master Task Checklist

> **Status baseline:** Repository is documentation-only (only `phase.md` existed before this documentation pass). No application features are implemented.  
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
| Project documentation set | Completed | Root docs created in this pass |
| Application scaffold (web/api) | Not Started | No app packages/source code |
| Database/Prisma | Not Started | No schema/migrations |
| Auth/CRM features | Not Started | No implementation |
| Tests/CI | Not Started | No test/CI config |

---

## Phase 0 — Discovery and Foundation

**Goal:** Establish product definition, UX system, repo structure, and technical foundation.  
**Priority:** Critical | **Dependency:** None | **Status:** Not Started

- [ ] **Project setup** (Status: Not Started, Priority: Critical)
  - [ ] Choose package manager/workspace strategy (npm/pnpm/yarn)
  - [ ] Scaffold monorepo structure (`apps/web`, `apps/api`, optional `packages/`)
  - [ ] Configure TypeScript, ESLint, Prettier, editor config
  - [ ] Create local dev scripts
  - [ ] Acceptance: frontend and backend start locally from documented commands

- [ ] **Architecture decisions (ADRs)** (Status: Not Started, Priority: Critical)
  - [ ] Auth strategy (secure sessions vs JWT cookies)
  - [ ] DB naming/ID strategy (UUID/cuid)
  - [ ] Soft-delete/archive policy
  - [ ] API conventions/error format
  - [ ] Acceptance: ADRs documented in repo

- [ ] **Design system** (Status: Not Started, Priority: High)
  - [ ] Define Nexora color tokens, typography scale, spacing, radii, shadows
  - [ ] Set up Tailwind + shadcn/ui base components
  - [ ] Create core UI patterns (page header, stat card, table, form field, empty state)
  - [ ] Validate responsive behavior and accessibility basics
  - [ ] Acceptance: consistent UI kit used by core screens

- [ ] **Repository setup** (Status: Not Started, Priority: High)
  - [ ] Initialize Git repository and branch strategy
  - [ ] Add PR/issue templates (optional)
  - [ ] Add CODEOWNERS/review rules (optional)
  - [ ] Acceptance: clean repo workflow documented

- [ ] **CI configuration** (Status: Not Started, Priority: High)
  - [ ] Lint job
  - [ ] Typecheck job
  - [ ] Test job (when tests exist)
  - [ ] Build job
  - [ ] Acceptance: CI runs on PRs and reports status

- [ ] **Environment and secrets setup** (Status: Not Started, Priority: Critical)
  - [ ] Create real `.env` files locally from `.env.example`
  - [ ] Document secret handling
  - [ ] Acceptance: no secrets committed; apps read env config

- [ ] **Database foundation** (Status: Not Started, Priority: Critical)
  - [ ] Set up PostgreSQL locally
  - [ ] Initialize Prisma
  - [ ] Create initial migration/seed workflow
  - [ ] Acceptance: DB connects; migrations/seed run

---

## Phase 1 — Core CRM Engine

**Goal:** Deliver a genuinely usable CRM foundation.  
**Priority:** Critical | **Dependency:** Phase 0 | **Status:** Not Started

### 1.1 Authentication
- [ ] Implement login/logout (Status: Not Started, Priority: Critical)
- [ ] Implement secure password hashing (Status: Not Started, Priority: Critical)
- [ ] Implement session/token auth with refresh/expiry handling (Status: Not Started, Priority: Critical)
- [ ] Implement password reset flow (when email available) (Status: Not Started, Priority: Medium)
- [ ] Seed initial admin account for development (Status: Not Started, Priority: High)
- [ ] Add auth rate limiting and safe error messages (Status: Not Started, Priority: High)
- [ ] Acceptance: admin can sign in/out securely; invalid/deactivated users blocked

### 1.2 User & Team Management
- [ ] Admin create/list/update users (Status: Not Started, Priority: Critical)
- [ ] Activate/deactivate users (Status: Not Started, Priority: Critical)
- [ ] Assign roles (Admin, Sales Manager, Sales Rep) (Status: Not Started, Priority: Critical)
- [ ] Define reassignment behavior for deactivated user records (Status: Not Started, Priority: High)
- [ ] Track created/updated metadata (Status: Not Started, Priority: Medium)
- [ ] Acceptance: admin manages users; deactivated users cannot sign in

### 1.3 RBAC & Authorization
- [ ] Backend role guards/policies (Status: Not Started, Priority: Critical)
- [ ] Record ownership/scope rules (Status: Not Started, Priority: Critical)
- [ ] Frontend route/menu gating (UX) (Status: Not Started, Priority: High)
- [ ] Authorization tests (allow/deny) (Status: Not Started, Priority: Critical)
- [ ] Acceptance: reps cannot access unauthorized records/endpoints

### 1.4 Leads
- [ ] Lead schema/model/migration (Status: Not Started, Priority: Critical)
- [ ] Lead CRUD + archive/restore APIs (Status: Not Started, Priority: Critical)
- [ ] Lead list/detail UI (Status: Not Started, Priority: Critical)
- [ ] Search, filters, sort, server-side pagination (Status: Not Started, Priority: High)
- [ ] Duplicate warning (no silent merge) (Status: Not Started, Priority: Medium)
- [ ] Acceptance: leads persist and are manageable end-to-end

### 1.5 Contacts
- [ ] Contact schema/model/migration (Status: Not Started, Priority: Critical)
- [ ] Contact CRUD + archive/restore APIs (Status: Not Started, Priority: Critical)
- [ ] Contact list/detail UI (Status: Not Started, Priority: High)
- [ ] Link contacts to companies (Status: Not Started, Priority: High)
- [ ] Acceptance: contacts link correctly and display related records

### 1.6 Companies
- [ ] Company schema/model/migration (Status: Not Started, Priority: Critical)
- [ ] Company CRUD + archive/restore APIs (Status: Not Started, Priority: Critical)
- [ ] Company list/detail UI (Status: Not Started, Priority: High)
- [ ] Related records (contacts/leads/deals) display (Status: Not Started, Priority: High)
- [ ] Acceptance: companies persist and show accurate relationships

### 1.7 Deals & Sales Pipelines
- [ ] Pipeline/stage/deal/stage-history schema (Status: Not Started, Priority: Critical)
- [ ] Seed default pipeline and stages (Status: Not Started, Priority: Critical)
- [ ] Deal CRUD + archive/restore APIs (Status: Not Started, Priority: Critical)
- [ ] Deal stage change endpoint with history (transactional) (Status: Not Started, Priority: Critical)
- [ ] Deal list/detail UI with stage updates (Status: Not Started, Priority: Critical)
- [ ] Acceptance: deals progress through stages with history recorded

### 1.8 Tasks & Activities
- [ ] Task/activity schema/migration (Status: Not Started, Priority: Critical)
- [ ] Task CRUD + complete/cancel APIs (Status: Not Started, Priority: Critical)
- [ ] Activity create/list APIs (Status: Not Started, Priority: High)
- [ ] Task list/detail UI + related-record panels (Status: Not Started, Priority: High)
- [ ] Activity timeline UI (Status: Not Started, Priority: High)
- [ ] Acceptance: users can create/complete follow-ups and see timeline

### 1.9 Dashboard & Basic Reports
- [ ] Dashboard metrics API with date filter (Status: Not Started, Priority: Critical)
- [ ] Dashboard UI cards/charts with loading/empty/error states (Status: Not Started, Priority: Critical)
- [ ] Per-rep summary (permission-scoped) (Status: Not Started, Priority: Medium)
- [ ] Metric formula documentation/tests (Status: Not Started, Priority: High)
- [ ] Acceptance: metrics reflect DB records and respect permissions

### 1.10 Basic Sales Automation
- [ ] Select and document Phase 1 automation rule (Status: Not Started, Priority: High)
- [ ] Implement idempotent automation handler (Status: Not Started, Priority: High)
- [ ] Store execution/debug trace (Status: Not Started, Priority: Medium)
- [ ] Tests for duplicate-event safety (Status: Not Started, Priority: High)
- [ ] Acceptance: automation executes once with no duplicates

### 1.11 Testing
- [ ] Unit tests for business rules (Status: Not Started, Priority: High)
- [ ] API integration tests (auth/CRUD/validation) (Status: Not Started, Priority: Critical)
- [ ] Authorization tests (Status: Not Started, Priority: Critical)
- [ ] E2E test for Phase 1 demo journey (Status: Not Started, Priority: High)
- [ ] Acceptance: critical tests pass in CI

### 1.12 Documentation
- [ ] Update README setup/commands to match real implementation (Status: Not Started, Priority: High)
- [ ] Update API/DB/ARCHITECTURE docs for implemented behavior (Status: Not Started, Priority: High)
- [ ] Record Phase 1 demo evidence (Status: Not Started, Priority: Medium)
- [ ] Acceptance: docs match actual system

**Phase 1 exit criteria (from phase.md):** all Phase 1 acceptance criteria demonstrated end-to-end.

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
- [ ] Acceptance: forecasts/imports/bulk actions are accurate, safe, and auditable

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

## Phase 4 — Automation Studio

**Priority:** High | **Dependency:** Phase 1 | **Status:** Not Started

- [ ] Workflow data model (trigger/conditions/actions) (Status: Not Started, Priority: Critical)
- [ ] Visual workflow builder UI (Status: Not Started, Priority: High)
- [ ] Execution engine with idempotency (Status: Not Started, Priority: Critical)
- [ ] Execution history and error details (Status: Not Started, Priority: High)
- [ ] Retry policy and safeguards (loop/runaway prevention) (Status: Not Started, Priority: Critical)
- [ ] Approval/permission controls for publishing workflows (Status: Not Started, Priority: High)
- [ ] Acceptance: workflows are observable, safe, and non-duplicative

## Phase 5 — Communication Hub

**Priority:** Medium | **Dependency:** Phase 1 + provider approvals | **Status:** Not Started

- [ ] Email integration (OAuth/provider setup) (Status: Not Started, Priority: High)
- [ ] Email sync and timeline association (Status: Not Started, Priority: High)
- [ ] Email templates and drafts (Status: Not Started, Priority: Medium)
- [ ] Calendar/meeting integration (Status: Not Started, Priority: Medium)
- [ ] Call logging (Status: Not Started, Priority: Medium)
- [ ] WhatsApp integration (official API, approved regions) (Status: Not Started, Priority: Medium)
- [ ] Consent/unsubscribe tracking (Status: Not Started, Priority: High)
- [ ] Acceptance: communication history is traceable, permission-safe, and sync status visible

## Phase 6 — Marketing and Customer Lifecycle

**Priority:** Medium | **Dependency:** Phase 1 + Phase 5 foundations | **Status:** Not Started

- [ ] Campaign management (Status: Not Started, Priority: Medium)
- [ ] Segmentation and saved audiences (Status: Not Started, Priority: Medium)
- [ ] Lead capture forms/landing integrations (Status: Not Started, Priority: Medium)
- [ ] Campaign attribution/reporting (Status: Not Started, Priority: High)
- [ ] Customer lifecycle stages (Status: Not Started, Priority: Medium)
- [ ] Support tickets and customer issue tracking (Status: Not Started, Priority: Medium)
- [ ] Acceptance: attribution is traceable and consent/permissions respected

## Phase 7 — Customization and Integrations

**Priority:** Medium | **Dependency:** Stable core platform | **Status:** Not Started

- [ ] Custom fields and validation (Status: Not Started, Priority: High)
- [ ] Custom layouts/views (Status: Not Started, Priority: Medium)
- [ ] Public API + scoped API keys (Status: Not Started, Priority: High)
- [ ] Webhooks (signing, retries, logs) (Status: Not Started, Priority: High)
- [ ] Integration directory/connections UI (Status: Not Started, Priority: Medium)
- [ ] Audit logs (Status: Not Started, Priority: High)
- [ ] Data export/retention controls (Status: Not Started, Priority: High)
- [ ] Acceptance: customization/integrations are secure, scoped, auditable

## Phase 8 — Enterprise Readiness

**Priority:** Long-term | **Dependency:** Prior phases + operational maturity | **Status:** Not Started

- [ ] Multi-workspace tenancy and strict data isolation (Status: Not Started, Priority: Critical)
- [ ] Advanced RBAC / record-level permissions (Status: Not Started, Priority: High)
- [ ] SSO and MFA (Status: Not Started, Priority: High)
- [ ] Compliance, audit, retention, deletion policies (Status: Not Started, Priority: High)
- [ ] Backup/restore procedures and tests (Status: Not Started, Priority: Critical)
- [ ] Billing/subscriptions/entitlements (Status: Not Started, Priority: Medium)
- [ ] Monitoring, alerting, load/resilience testing (Status: Not Started, Priority: High)
- [ ] Mobile experience/apps (Status: Not Started, Priority: Medium)
- [ ] Acceptance: enterprise controls are tested, auditable, and operationally supported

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
| D-001 | Auth strategy (session vs JWT cookies) | Phase 1 auth | Open |
| D-002 | Package manager / monorepo tool | Phase 0 setup | Open |
| D-003 | Prisma schema location | Phase 0/1 DB | Open |
| D-004 | Archive vs hard-delete policy | Data model/API | Open |
| D-005 | Lead/contact name model (single vs first/last) | Schema/forms | Open |
| D-006 | Email provider for password reset/inbox | Phase 1/5 | Open |
| D-007 | AI provider/model/cost limits | Phase 3 | Open |
