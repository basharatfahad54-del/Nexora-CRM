# Nexora CRM — Product Requirements Document (PRD)

> **Status:** Product requirements baseline; implementation is tracked separately in `PROJECT_STATUS.md` and `TASKS.md`.  
> **Primary reference:** [`phase.md`](./phase.md)  
> **Related:** [`AGENTS.md`](./AGENTS.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), [`DATABASE.md`](./DATABASE.md), [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md), [`TASKS.md`](./TASKS.md)

## 1. Product Information

| Field | Value |
|---|---|
| Product name | Nexora CRM |
| Product type | Modern AI-powered Customer Relationship Management SaaS |
| Tagline | One Platform. Every Customer. Smarter Sales. |
| Document status | Baseline PRD aligned to `phase.md` v1.0 |
| Current implementation status | **Partially implemented** — core CRM modules exist; roadmap acceptance criteria remain open |

### Vision
Build a dependable, modern, extensible CRM that helps businesses manage the full customer lifecycle: capture prospects, qualify leads, build relationships, progress opportunities, close deals, communicate with customers, and understand business performance.

### Mission
Give sales-driven teams a clear, trustworthy system for daily CRM work—powerful enough to grow with them, simple enough to use every day.

### Target market
- **Initial:** Small and medium-sized businesses and sales-driven teams.
- **Design for later:** Agencies, service companies, larger organizations, and enterprise customers.

### Product objectives
1. Deliver a reliable Core CRM (Phase 1) with end-to-end workflows.
2. Make sales data accurate, traceable, and actionable.
3. Improve follow-up consistency and pipeline visibility.
4. Add AI assistance that is grounded and user-controlled.
5. Enable safe automation and integrations over time.
6. Maintain security, accessibility, and scalability as core qualities.

## 2. Competitor Analysis (Inspiration Only)

Nexora must learn from these products without copying branding, UI, or proprietary implementation.

| Product | Strengths to learn from | Nexora application |
|---|---|---|
| HubSpot | Approachable UX, connected CRM/marketing workflows, reporting clarity | Keep workflows simple, connected, and easy to adopt |
| Salesforce | Extensibility, permissions model, customization, enterprise practices | Design clear RBAC, auditability, and configurable platform foundations |
| Pipedrive | Clear deal pipeline focus, sales activity management | Make pipeline/deal progression and follow-ups fast and visible |
| Zoho CRM | Broad business functionality, automation and reporting breadth | Plan modular breadth while delivering in phases |
| Attio | Modern workspace feel, flexible data organization | Use clean, modern data-centric UI and flexible entity relationships |
| Freshsales | AI-assisted sales workflows and lead intelligence | Add grounded AI summaries/scoring/drafts with user approval |

## 3. User Personas

### Persona A: Admin / Workspace Owner
- **Goal:** Set up workspace, manage users, control access, monitor performance.
- **Pain points:** messy permissions, unclear ownership, unreliable reporting.
- **Needs:** user management, role control, global visibility, safe settings.

### Persona B: Sales Manager
- **Goal:** Monitor team pipeline and coach reps to close deals.
- **Pain points:** poor visibility into activities, stale deals, inconsistent follow-up.
- **Needs:** team views, pipeline/reporting, assignment, overdue-task visibility.

### Persona C: Sales Representative
- **Goal:** Manage assigned leads/deals and close business efficiently.
- **Pain points:** scattered customer context, missed follow-ups, slow data entry.
- **Needs:** quick lead/deal updates, task reminders, clear timelines, easy next actions.

### Persona D: Marketing User (Future)
- **Goal:** Run campaigns and hand off qualified leads.
- **Needs:** segments, campaigns, attribution, consent-aware workflows.

### Persona E: Support User (Future)
- **Goal:** Resolve customer issues with full context.
- **Needs:** tickets, conversation history, linked customer records.

### Persona F: Read-only / Analyst (Future)
- **Goal:** View reports without changing operational data.
- **Needs:** scoped read access, exports/reports, audit-safe visibility.

## 4. User Roles & Permissions (High-Level)

| Role | Phase | Typical permissions |
|---|---|---|
| Admin | Phase 1 | Full workspace management, all records, users/roles, settings |
| Sales Manager | Phase 1 | Team-scoped records, assignment, team reports/pipeline visibility |
| Sales Representative | Phase 1 | Own/assigned records, personal tasks/activities, assigned pipeline |
| Marketing User | Future | Campaigns/segments/marketing records within scope |
| Support User | Future | Tickets/conversations/support records within scope |
| Read-only / Analyst | Future | Read-only access to permitted records/reports |

**Permission rules:**
- Backend enforces all authorization (RBAC + record scope/ownership).
- Frontend hides/disable controls for UX only.
- Record access must be explicit and testable.
- Deactivated users cannot sign in.

## 5. Product Modules & Functional Requirements

For each module: requirements are the target behavior; see `PROJECT_STATUS.md` for verified implementation status.

### 5.1 Dashboard
- **Purpose:** Provide a quick, accurate overview of sales activity and priorities.
- **Primary users:** Admin, Sales Manager, Sales Rep.
- **Key actions:** view metrics, filter by date range, drill into lists.
- **Functional requirements:**
  - Show metrics from persisted DB records only (no hardcoded values).
  - Phase 1 metrics: total leads, leads by status, open deal count, total open pipeline value, won deal value (selected range), pending tasks, overdue tasks, basic per-rep summary.
  - Date filter (e.g., last 30 days/custom range) with clearly defined semantics.
  - Respect user data permissions.
  - Useful empty/loading/error states.
- **Acceptance criteria:** metrics match known test data; permissions/filtering are correct.

### 5.2 Leads
- **Purpose:** Capture, qualify, and track prospects.
- **Required fields (Phase 1):** name, email, phone, company (text/link as designed), source, status, priority, assigned representative, notes, timestamps.
- **Actions:** create, view, edit, archive, restore; search/filter/sort/paginate; view detail timeline.
- **Statuses:** New, Contacted, Qualified, Converted, Lost.
- **Priorities:** Low, Medium, High.
- **Sources:** Website, Referral, Social Media, Campaign, Import, Manual, Other.
- **Validation:** required fields, email/phone format normalization, valid enum values, valid owner.
- **Behavior:** detect likely duplicates and warn; do not silently merge.
- **Acceptance criteria:** CRUD persists; filters/search/pagination work server-side; permissions enforced.

### 5.3 Contacts
- **Purpose:** Manage people associated with companies and deals.
- **Key fields:** name, email, phone, company relationship, job title (optional), notes, owner, timestamps.
- **Actions:** create/edit/view/archive/restore, link to company, view related records.
- **Validation:** valid company link, normalized contact info, permission checks.
- **Acceptance criteria:** contact-company relationships are consistent and visible.

### 5.4 Companies
- **Purpose:** Manage account/company records.
- **Key fields:** name, website, industry (optional), phone/address (optional), notes, owner, timestamps.
- **Actions:** create/edit/view/archive/restore, view related contacts/leads/deals.
- **Validation:** unique/duplicate warning strategy (defined in Phase 0/1), valid URL/phone formats.
- **Acceptance criteria:** company detail shows accurate related records.

### 5.5 Deals & Sales Pipelines
- **Purpose:** Track opportunities through sales stages.
- **Deal fields:** title, linked lead/contact/company, estimated value, currency, expected close date, pipeline, stage, assigned rep, notes, timestamps.
- **Default stages (Phase 1):** New Opportunity, In Discussion, Proposal, Negotiation, Won, Lost.
- **Actions:** create/edit/view/archive; change stage; view stage history; filter by stage/owner/close date/pipeline.
- **Rules:** invalid links blocked; stage changes recorded in history; Won/Lost outcomes consistent.
- **Acceptance criteria:** stage transitions persist with history; dashboard reflects outcomes.

### 5.6 Tasks
- **Purpose:** Manage follow-ups and work items.
- **Fields:** title, description, due date/time, assigned user, status, related record (lead/contact/company/deal), timestamps.
- **Statuses:** Pending, Completed, Cancelled.
- **Actions:** create/edit/complete/cancel; filter by status/due/owner; view upcoming/overdue.
- **Acceptance criteria:** overdue logic is correct; related-record visibility works.

### 5.7 Activities / Timeline
- **Purpose:** Preserve customer interaction history.
- **Actions:** add notes/activities, view chronological timeline on related records.
- **Rules:** immutable or auditable edits per policy (decided in Phase 0); timestamps and actor recorded.
- **Acceptance criteria:** timeline shows accurate, permission-filtered events.

### 5.8 Calendar
- **Purpose:** View follow-ups/meetings (Phase 2+ integration depth).
- **Phase 1 minimum:** due-date visibility via tasks; full calendar view can be Phase 2.
- **Acceptance criteria (when implemented):** calendar reflects task/meeting records and timezone rules.

### 5.9 Notifications
- **Purpose:** Alert users to important events (assignment, overdue, automation outcomes).
- **Actions:** list, mark read/unread, navigate to source record.
- **Rules:** no duplicate notifications for same idempotent event.
- **Acceptance criteria:** notifications are permission-safe and deduplicated.

### 5.10 Reports
- **Purpose:** Provide operational and sales insights.
- **Phase 1:** basic dashboard summaries and per-rep summary.
- **Phase 2+:** conversion, activity, forecast, campaign reports.
- **Rules:** documented formulas, date semantics, permission scope.
- **Acceptance criteria:** report numbers reconcile with stored records.

### 5.11 Nexora AI
- **Purpose:** Assist users with grounded CRM insights and drafts.
- **Phase 3 required:** AI Lead Summary; AI Sales Email Draft.
- **Expanded:** qualification assistance, next-best action, risk summary, NL search, draft reports.
- **Rules:** backend-only provider calls; minimum context; permission checks; no auto-send/auto-mutate; user confirmation required; label AI output; handle errors/timeouts.
- **Acceptance criteria:** outputs grounded in CRM data; no unauthorized access; failures safe.

### 5.12 Automation Studio
- **Purpose:** Automate repeatable workflows safely.
- **Phase 1 minimum:** one DB-backed automation (e.g., Qualified lead creates follow-up task) with idempotency and debug trace.
- **Phase 4:** visual builder, triggers/conditions/actions, execution history, retries, safeguards.
- **Acceptance criteria:** no duplicate side effects; observable execution; permission-controlled config.

### 5.13 Communication Hub
- **Purpose:** Centralize customer communications.
- **Future scope:** email integration/sync, templates, calendar/meeting integration, call logs, WhatsApp (official APIs only), unified inbox.
- **Rules:** official APIs, consent/unsubscribe handling, no credentials in frontend, clear delivery/sync status.
- **Acceptance criteria:** communication history is permission-safe and traceable.

### 5.14 Marketing
- **Purpose:** Manage campaigns and lifecycle progression.
- **Future scope:** campaigns, segments, lead capture forms, attribution, lifecycle stages.
- **Acceptance criteria:** attribution traceable; consent respected.

### 5.15 Customer Support
- **Purpose:** Track post-sale customer issues.
- **Future scope:** tickets, assignment, SLA/escalation rules, support history on records.
- **Acceptance criteria:** tickets linked to correct customer entities.

### 5.16 Team Management
- **Purpose:** Manage workspace users and access.
- **Phase 1:** create users, assign roles, activate/deactivate, assign records.
- **Rules:** deactivated users cannot sign in; define reassignment behavior.
- **Acceptance criteria:** admin can manage users; role restrictions enforced.

### 5.17 Settings
- **Purpose:** Workspace/profile configuration.
- **Phase 1:** basic profile/workspace settings as needed.
- **Future:** custom fields/layouts, integrations, billing, audit controls.
- **Acceptance criteria:** settings changes validated and permission-checked.

### 5.18 Integrations
- **Purpose:** Connect Nexora with external systems.
- **Future scope:** email/calendar/WhatsApp providers, webhooks, public API, marketplace.
- **Rules:** scoped/revocable credentials, signed webhooks, observable sync health.
- **Acceptance criteria:** integrations auditable and least-privilege.

## 6. Cross-Cutting Functional Requirements

### Authentication & authorization
- Secure login/logout.
- Password hashing (modern algorithm).
- Session/token strategy chosen via Phase 0 ADR.
- Password reset when email infrastructure exists.
- RBAC + record ownership/scope checks in backend.
- Protected frontend routes.

### Data handling
- Server-side pagination/filter/sort for lists.
- Archive/restore for core business records.
- Audit metadata (`created_at`, `updated_at`, actor fields where appropriate).
- Validation and normalization on all inputs.

### Observability & operations
- Structured logs (no secrets).
- Error tracking (planned).
- Automation/integration execution logs.

## 7. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Security | Backend RBAC/ownership enforcement, hashed passwords, input validation, rate limiting, secret management, secure cookies/tokens |
| Performance | Server-side pagination, indexed queries, efficient dashboard aggregations, avoid N+1 patterns |
| Reliability | Transactional multi-record updates, idempotent automations, safe retries, clear failure states |
| Scalability | Modular monolith with clear domain boundaries; scale vertically/horizontally as needed later |
| Accessibility | Keyboard support, semantic UI, labels, focus states, color-independent status |
| Responsiveness | Works on desktop/tablet/mobile for core workflows |
| Maintainability | TypeScript, modular code, tests, docs, ADRs, consistent conventions |
| Privacy | Minimum necessary data to AI/integrations, consent handling, no secrets/PII leaks in logs |

## 8. Phased Roadmap (Aligned to `phase.md`)

| Phase | Name | Focus | Status |
|---|---|---|---|
| Phase 0 | Discovery and Foundation | UX/system/architecture setup, CI, docs, local run | Completed |
| Phase 1 | Core CRM Engine | Auth, users, leads/contacts/companies, deals, tasks, dashboard, 1 automation | In Progress |
| Phase 2 | Sales Intelligence | Multi-pipeline, forecasting, scoring, imports/exports, reports | Not Started |
| Phase 3 | Nexora AI | Grounded lead summary, email draft, AI insights | Not Started |
| Phase 4 | Automation Studio | Workflow builder, execution history, safeguards | Not Started |
| Phase 5 | Communication Hub | Email/calendar/calls/WhatsApp integrations | Not Started |
| Phase 6 | Marketing and Customer Lifecycle | Campaigns, segments, support, lifecycle | Not Started |
| Phase 7 | Customization and Integrations | Custom fields, APIs, webhooks, marketplace foundations | Not Started |
| Phase 8 | Enterprise Readiness | Multi-tenancy, SSO/MFA, billing, compliance, scale ops | Not Started |

### Phase dependencies (summary)
- Phase 0 -> Phase 1 (foundation required).
- Phase 1 -> Phase 2/3/4 (core entities/workflows required).
- Phase 2/3/4 -> Phase 5/6 (reliable CRM + events/context required).
- Phase 5/6/7 foundations -> Phase 8 enterprise/commercial scale.

### Exit/acceptance criteria
Use the acceptance criteria defined in [`phase.md`](./phase.md) and tracked in [`TASKS.md`](./TASKS.md). A phase is complete only when its criteria are demonstrated.

## 9. Risks & Open Decisions

| Item | Type | Notes |
|---|---|---|
| Auth strategy (session vs JWT cookies) | Open decision | Choose in Phase 0 ADR; must be secure and backend-enforced |
| Package manager / monorepo tool | Open decision | Choose in Phase 0 (npm/pnpm/yarn/workspaces) |
| Prisma schema location | Open decision | `prisma/` or `apps/api/prisma/` |
| Soft-delete vs archive policy details | Open decision | Define per entity; preserve business history |
| Duplicate detection/merge policy | Open decision | Warn first; no silent merges |
| Email/WhatsApp providers | Open decision | Verify official APIs, region, consent requirements |
| AI provider/model/cost limits | Open decision | Backend-only, configurable, monitored |

## 10. Out of Scope for Phase 1 (Explicit)

- Enterprise multi-tenancy
- Complex team hierarchies
- Microservices/Kubernetes
- Redis/message brokers (unless justified later)
- Full marketing automation
- Full omnichannel messaging
- Visual automation builder
- Autonomous AI agents
- Native mobile apps
- Subscription billing
- Public integration marketplace
