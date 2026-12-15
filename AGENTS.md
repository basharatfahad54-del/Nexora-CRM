# AGENTS.md — Nexora CRM AI Development Instructions

> **Purpose:** This is the primary instruction file for AI coding agents and developers working on Nexora CRM. Read this file before making changes. Follow it together with `phase.md` (product baseline) and the other root documentation.

## 1. Project Overview

### Product identity
- **Name:** Nexora CRM
- **Type:** Modern AI-powered Customer Relationship Management SaaS
- **Tagline:** *One Platform. Every Customer. Smarter Sales.*
- **Category:** CRM and sales management platform for small-to-medium sales-driven teams, designed to scale to larger organizations over time.

### Product vision
Build a dependable, modern, extensible CRM that helps businesses manage the full customer lifecycle: capture prospects, qualify leads, build relationships, progress opportunities, close deals, communicate with customers, and understand business performance.

Nexora should combine the usability of modern SaaS products with the depth expected from a serious CRM. It should become more capable in deliberate phases rather than attempting to ship every advanced feature at once.

### Main objectives
- Deliver a genuinely usable Core CRM (Phase 1) before advanced features.
- Provide clear, trustworthy, database-driven sales workflows.
- Make AI useful, grounded, and user-controlled.
- Build automation that is observable, safe, and idempotent.
- Keep the product secure, accessible, responsive, and maintainable.

### Development philosophy
- **Useful before impressive:** features must solve a real workflow.
- **End-to-end completeness:** no feature is done until UI, API, validation, authorization, persistence, error handling, and tests work together.
- **AI with user control:** AI suggests and drafts; users approve consequential actions.
- **Automation with safeguards:** workflows need history, error handling, and duplicate prevention.
- **Configurable, not confusing:** sensible defaults first, progressive customization later.
- **Secure by design:** authorization is enforced by the backend.
- **Reliable data:** dashboards and reports use persisted, traceable records.
- **Consistent experience:** predictable navigation, patterns, terminology, and visual language.
- **Scalable architecture:** start as a modular monolith; add distributed infrastructure only when justified.

### Current repository reality (inspect before acting)
- **Current state (verified):** this repository currently contains only `phase.md` (product planning baseline). There is no application source code, no package manifests, no database schema/migrations, no `.env`, and no Git history at the time of this documentation pass.
- **Implication:** do not claim features are implemented. When scaffolding begins, create the planned structure documented in `README.md` and `ARCHITECTURE.md`.
- **Primary references:** `phase.md`, `PRD.md`, `ARCHITECTURE.md`, `TECH_STACK.md`, `DATABASE.md`, `API_DOCUMENTATION.md`, `TASKS.md`.

---

## 2. Mandatory AI Rules

These rules are non-negotiable.

1. **Inspect existing code before modifying it.** Read the relevant files, configs, and docs first.
2. **Read relevant documentation before implementing features.** At minimum: `AGENTS.md`, `phase.md`, `PRD.md`, `ARCHITECTURE.md`, `TASKS.md`, and the module-specific doc.
3. **Follow the existing architecture.** Do not introduce new patterns casually. If a change is needed, document the decision (ADR) and update docs.
4. **Never unnecessarily rewrite working code.** Prefer minimal, targeted changes.
5. **Never introduce fake functionality.** No dead buttons, no fake charts, no placeholder saves, no hardcoded "success" flows.
6. **Never use hardcoded dashboard data in production functionality.** Metrics must come from persisted records with documented formulas.
7. **Never create dead buttons or placeholder interactions.** If a control exists, it must work or be hidden/clearly marked as unavailable in non-production planning UI (not in production).
8. **Never expose API keys or secrets.** Secrets stay server-side and in env/secret stores. Never log secrets. Never send provider keys to the browser.
9. **Never bypass backend authorization.** Frontend guards are UX only. Every API endpoint must enforce authentication, role/permission, and record-scope checks.
10. **Never silently remove existing features.** Preserve working behavior unless explicitly requested and documented.
11. **Always implement features end-to-end.** UI + API + validation + authorization + DB + error states + tests + docs.
12. **Always test important functionality.** Run relevant tests/checks and report actual results. If something cannot be tested, say why.
13. **Update documentation when architecture changes.** Keep docs consistent with the code.
14. **Preserve `phase.md` intent and terminology.** Do not silently discard or rename roadmap scope.
15. **Distinguish status honestly.** Mark work as Implemented, Partially Implemented, Planned, or Blocked based on evidence.
16. **Use safe data practices.** Use synthetic/demo data in development. Never commit real credentials or customer data.
17. **Do not claim completion without verification.** A phase/feature is complete only when acceptance criteria are demonstrated.

---

## 3. Frontend Rules

### Stack and conventions
- **Framework:** Next.js (App Router) + React + TypeScript.
- **Styling:** Tailwind CSS with design tokens (CSS variables) for the Nexora design system.
- **Components:** shadcn/ui (or equivalent accessible primitives) as the base, extended with Nexora-specific wrappers.
- **Icons:** Lucide icons (small, consistent stroke/size).
- **Forms:** React Hook Form + Zod schema validation (shared schemas where practical).
- **Data fetching:** use a consistent pattern (server components where appropriate; typed client fetching/mutations with clear loading/error handling). Do not mix ad-hoc patterns.

### Component and code rules
- Use TypeScript strictly; avoid `any` unless justified and contained.
- Build reusable components for repeated UI patterns (page header, stat card, data table, filter bar, empty state, status badge, form field, confirm dialog).
- Keep components focused. Separate data fetching, presentation, and form logic when complexity grows.
- Use consistent naming: `PascalCase` for components, `camelCase` for functions/variables, `kebab-case` for file/folder names where project convention dictates.
- Keep route/module structure aligned with the product modules (dashboard, leads, contacts, companies, deals, tasks, etc.).
- Never hardcode business data in UI components. Use API-driven data or clearly isolated mock fixtures for development-only stories/tests.
- Handle all UI states: loading, empty, success, error, disabled, and permission-denied.
- Use optimistic updates only when safe and reversible; always reconcile with server response.

### Accessibility and responsiveness
- All core workflows must work on desktop, tablet, and mobile layouts.
- Use semantic HTML, labels, keyboard-accessible controls, visible focus states, and proper ARIA where needed.
- Color must not be the only status indicator (pair with text/icon).
- Ensure dialogs, dropdowns, tables, and forms are keyboard and screen-reader friendly.
- Respect reduced-motion preferences for non-essential animation.

### Frontend security/UX safety
- Protect routes on the client for UX, but rely on backend authorization for security.
- Show permission-denied states clearly; do not leak restricted record data in UI bundles/responses.
- Confirm destructive actions (delete/archive/remove access/bulk destructive operations).
- Avoid unnecessary confirmation for routine saves.

---

## 4. UI/UX Rules (Nexora Design System)

**UI/UX is a major priority.** Nexora must look like a premium commercial SaaS product.

### Design references (inspiration only, do not copy)
- HubSpot (approachability, connected workflows)
- Attio (clarity, modern data workspace)
- Linear (precision, calm density)
- Stripe (craft, hierarchy, restraint)
- Pipedrive (sales workflow focus)
- Salesforce (configurability, enterprise patterns)

Use these as design inspiration only. Nexora must have original UX, branding, and implementation.

### Design personality
Modern, premium, minimal, professional, clean, intelligent, consistent, easy to navigate.

### Typography rules (critical)
Use medium-sized, readable typography. **Do not use oversized text.**

| Element | Size | Notes |
|---|---:|---|
| Main page heading | 22–26px | Semibold; one per page |
| Section heading | 17–20px | Semibold |
| Card heading | 14–16px | Semibold/medium |
| Body text | 14–15px | Regular; default UI text |
| Table text | 13–14px | Regular; dense but readable |
| Secondary label/meta | 12–13px | Muted color |
| Buttons | 13–14px | Medium weight; no oversized CTAs |

Additional typography rules:
- Use a consistent type scale and line height (generous but not airy).
- Prefer one sans-serif UI font family with good numerals (e.g., Inter/Geist-style choice decided at scaffold time).
- Avoid huge dashboard hero numbers; use clear, moderately sized metric values with labels.
- Avoid long descriptive paragraphs in the product UI. Use concise labels and helper text only where needed.
- Keep truncation/tooltips for long IDs/emails/names in dense tables.

### Layout rules
- **Navigation:** clean left sidebar (collapsible), compact top bar (search, quick actions, notifications, user menu).
- **Spacing:** compact but comfortable. Use consistent spacing tokens; avoid huge empty areas.
- **Content width:** use readable max widths for forms/settings; full-width for data tables/dashboards where appropriate.
- **Cards:** subtle borders, light background, modest radius, restrained shadow. No oversized decorative cards.
- **Tables:** professional data tables with sticky header (where useful), row hover, clear alignment, sortable columns, pagination, empty/loading states.
- **Forms:** organized sections, clear labels, inline validation, sensible defaults, logical field grouping.
- **Dialogs/drawers:** use for focused create/edit flows; avoid overusing modals.
- **Filters/search:** visible, easy to reset, consistent placement above lists.
- **Icons:** small and meaningful (16–20px typical). No decorative icon overload.
- **Buttons:** consistent heights/sizes; primary/secondary/ghost/destructive variants with clear hierarchy.
- **Empty states:** concise explanation + one primary next action.
- **Loading states:** skeletons/spinners that match layout; no layout jump.
- **Error states:** clear message, recovery action, no raw stack traces.

### Dashboard design
The dashboard should display important information without overwhelming the user.
- Show a small set of high-value metrics (e.g., Total Leads, Active Deals, Pipeline Value, Won Revenue, Conversion Rate, Pending Tasks).
- Use clean charts with labels, units, date range, and useful empty states.
- Use concise card labels and moderate number sizes.
- Provide filters (e.g., date range) that actually affect data.
- Respect user permissions in all metrics.

### Color direction
Create a distinctive Nexora visual identity (do not copy competitor palettes).
- **Backgrounds:** white / soft neutral surfaces.
- **Text:** deep navy/slate primary text; muted secondary text.
- **Primary accent:** indigo/blue family for primary actions and active states.
- **Borders:** subtle neutral borders/dividers.
- **Status colors:** soft, accessible green/amber/red/blue for success/warning/danger/info; never rely on color alone.
- **Shadows:** minimal and controlled.
- **Theme:** support a coherent light theme first; keep tokens ready for a future dark theme.

### UX principles
1. Every screen has a clear purpose.
2. Important actions are easy to find.
3. Forms are simple and organized.
4. Tables support sorting, searching, filtering, and pagination (server-side for real datasets).
5. Use concise labels instead of long explanations.
6. Avoid unnecessary confirmation dialogs.
7. Use confirmation for destructive actions.
8. Keep navigation predictable.
9. Maintain consistent interactions across modules.
10. Make the interface responsive and accessible.
11. Show real system state (loading/empty/error/success).
12. Do not show dead/fake modules as functional controls in production.

---

## 5. Backend Rules

### Stack and conventions
- **Framework:** NestJS + TypeScript.
- **API style:** RESTful JSON APIs, versioned (`/api/v1`).
- **Docs:** Swagger/OpenAPI kept in sync with implemented endpoints.
- **Validation:** DTO validation (class-validator/class-transformer or equivalent) on every input boundary.
- **Auth:** secure server-side auth (JWT in httpOnly cookies or equivalent secure session strategy chosen in Phase 0 ADR), password hashing, RBAC.

### Architecture rules
- Use a modular monolith. One domain module per core area (auth, users, leads, contacts, companies, deals, tasks, activities, notifications, dashboard, etc.).
- Separate concerns: controller (transport) -> service (application logic) -> repository/Prisma (data access) -> DTOs/validators.
- Keep business rules in services/domain layer, not in controllers.
- Use consistent error responses and HTTP status codes.
- Never trust client-provided ownership/role fields for authorization decisions.
- Apply rate limiting to sensitive endpoints (auth, password reset, AI).
- Use transactions for multi-record writes (e.g., stage change + history).
- Implement idempotency/duplicate safeguards for automations and retryable operations.
- Log operational/security events without leaking secrets or sensitive personal data.

### Endpoint rules
- Use plural resource names (`/leads`, `/deals`).
- Support pagination, sorting, filtering for list endpoints.
- Return clear 400/401/403/404/409/422/429/500 responses with a consistent error shape.
- Do not expose internal stack traces.
- Enforce ownership/team/role scope on reads and writes.

---

## 6. Database Rules

- **Database:** PostgreSQL.
- **ORM:** Prisma.
- Use stable primary keys (UUID or cuid; decide in Phase 0 and apply consistently).
- Define foreign keys, indexes, constraints, and enums deliberately.
- Add `created_at` and `updated_at` to business tables; track `created_by`/`updated_by` where useful.
- Prefer archive/soft-delete for important business records (leads, contacts, companies, deals, tasks) over hard delete.
- Record important history (deal stage changes, audit-relevant changes where required).
- Store money as amount + currency code; define precision/decimal rules.
- Define timezone behavior for date/time fields (store UTC timestamps; handle display in UI).
- Use migrations for all schema changes; never edit applied migrations.
- Add indexes for frequent search/filter/join fields (owner, status, stage, email, created_at, foreign keys).
- Use transactions for multi-step consistency.
- Keep schema aligned with `DATABASE.md` and Prisma schema.

---

## 7. Testing Rules

Testing is required for real feature completion.

- **Unit tests (Jest):** business rules, validation helpers, metric calculations, permission logic, automation idempotency.
- **API integration tests:** auth, CRUD, validation, pagination/filtering, error handling, transactions.
- **Authorization tests:** role and record-ownership boundaries (allowed and denied cases).
- **Validation tests:** invalid payloads, missing fields, boundary values, malformed IDs.
- **Database tests:** relationships, constraints, migrations, transaction rollback behavior.
- **E2E tests (Playwright, where appropriate):** critical user journeys (Phase 1 demo journey).
- **Accessibility/responsive checks:** keyboard navigation, focus, basic axe checks, mobile/tablet layouts.
- **AI tests:** mock provider; test grounding, error/timeout handling, no unauthorized data access, no auto-send/auto-mutate.

Rules:
- Do not mark features complete without passing relevant tests.
- Test failure cases, not only happy paths.
- Use synthetic test data.
- Keep tests deterministic.

---

## 8. Development Workflow

Follow this workflow for every non-trivial task:

1. **Understand the requirement.** Confirm the phase, scope, and acceptance criteria.
2. **Inspect existing code.** Read relevant files and current behavior.
3. **Read relevant documentation.** `phase.md`, `AGENTS.md`, and module docs.
4. **Plan the implementation.** Identify schema/API/UI/test impacts and risks.
5. **Implement the feature.** End-to-end, in small coherent steps.
6. **Test the feature.** Run lint/typecheck/tests/manual checks as applicable.
7. **Fix issues.** Resolve regressions and edge cases.
8. **Update documentation.** README/API/DB/ARCHITECTURE/TASKS/PRD as needed.
9. **Report completed and remaining work.** Be honest about what was verified and what is pending.

### Definition of done (feature)
A feature is done only when:
- Behavior is documented.
- UI states exist (loading/empty/success/error).
- Backend validation and authorization exist.
- Data persists correctly (if applicable).
- Errors are safe and understandable.
- Tests cover important success/failure cases.
- Responsive/accessibility basics are checked.
- Docs are updated.
- No dead buttons, fake metrics, or placeholder behavior remain.

### When blocked or uncertain
- State the assumption clearly.
- Prefer the safer, simpler, documented option.
- Do not invent integrations, credentials, or product behavior.
- Add an open decision to the relevant doc/TASKS note.
