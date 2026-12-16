# Nexora CRM — Technology Stack

> **Status:** The core application stack is implemented. Planned additions are identified separately.  
> See [`phase.md`](./phase.md), [`ARCHITECTURE.md`](./ARCHITECTURE.md), and [`PROJECT_STATUS.md`](./PROJECT_STATUS.md).

## 1. Stack Summary

| Layer | Technology | Status |
|---|---|---|
| Frontend | Next.js 14 + React 18 + TypeScript | Implemented |
| Styling/UI | Tailwind CSS + Lucide + Nexora design tokens | Implemented |
| Forms/Validation | Native form handling; shared RHF/Zod patterns remain optional | Partial |
| Backend | NestJS 10 + TypeScript | Implemented |
| API | REST + Swagger/OpenAPI, `/v1` | Implemented |
| Database | PostgreSQL 16 | Implemented |
| ORM | Prisma 6 | Implemented |
| AI | Backend provider integration and guarded endpoints | Partial |
| Auth | JWT in httpOnly cookie, bcryptjs, RBAC | Implemented |
| Testing | Jest unit tests; API integration and Playwright E2E planned | Partial |
| Tooling | npm workspaces, TypeScript checks, ESLint for web | Implemented |

## 2. Frontend

### Next.js
- **What it does:** React framework for routing, rendering, bundling, and app structure.
- **Why selected:** Mature ecosystem, strong TypeScript support, good DX, supports scalable SaaS app structure.
- **Where used:** `apps/web` for workspace and auth pages.
- **Considerations:** Use App Router; keep server/client component boundaries clear; protect routes; avoid leaking secrets to client bundles.

### React
- **What it does:** UI component library.
- **Why selected:** Industry standard, rich ecosystem, pairs naturally with Next.js.
- **Where used:** All frontend components.
- **Considerations:** Prefer accessible, composable components; avoid unnecessary client-side state.

### TypeScript
- **What it does:** Static typing for JavaScript.
- **Why selected:** Reduces runtime bugs, improves refactoring and API contracts.
- **Where used:** Frontend and backend code.
- **Considerations:** Enable strict mode; avoid `any`; share types/contracts where useful.

### Tailwind CSS
- **What it does:** Utility-first CSS framework.
- **Why selected:** Fast, consistent styling with design tokens and responsive utilities.
- **Where used:** All frontend styling.
- **Considerations:** Define Nexora tokens (colors, spacing, typography) centrally; avoid inconsistent arbitrary values.

### shadcn/ui
- **What it does:** Accessible component patterns built on Radix-style primitives.
- **Why selected:** High-quality base components that can be customized to Nexora's brand.
- **Where used:** Forms, dialogs, dropdowns, tables, tabs, inputs, buttons.
- **Considerations:** Wrap/customize for consistent Nexora look; verify keyboard/accessibility behavior.

### Lucide Icons
- **What it does:** Icon set for UI actions/status.
- **Why selected:** Clean, consistent, lightweight icons.
- **Where used:** Navigation, buttons, status indicators, empty states.
- **Considerations:** Keep icon sizes consistent (typically 16–20px); use labels for important actions.

### React Hook Form
- **What it does:** Form state and validation integration.
- **Why selected:** Performant forms with clear validation flow.
- **Where used:** Login, lead/contact/company/deal/task forms, settings.
- **Considerations:** Use controlled patterns only when needed; show inline field errors.

### Zod
- **What it does:** Schema validation and type inference.
- **Why selected:** Reliable runtime validation with TypeScript inference.
- **Where used:** Frontend form schemas and (optionally shared) DTO-aligned validation.
- **Considerations:** Keep schemas aligned with backend DTO rules.

## 3. Backend

### NestJS
- **What it does:** Structured Node.js backend framework.
- **Why selected:** Modular architecture, DI, guards/pipes/interceptors, strong fit for modular monolith.
- **Where used:** `apps/api` for REST API and business logic.
- **Considerations:** Keep modules domain-focused; enforce auth/validation via guards/pipes.

### REST APIs
- **What it does:** HTTP JSON interface between frontend and backend.
- **Why selected:** Simple, widely understood, easy to document and test.
- **Where used:** All client-server communication.
- **Considerations:** Versioned (`/v1`), consistent errors, pagination/filtering, proper status codes.

### Swagger / OpenAPI
- **What it does:** API contract documentation and interactive testing UI.
- **Why selected:** Keeps API discoverable and aligned with implementation.
- **Where used:** Backend API docs (planned `/api/docs`).
- **Considerations:** Document auth, schemas, errors; keep in sync with real endpoints.

## 4. Database

### PostgreSQL
- **What it does:** Relational database.
- **Why selected:** Reliable, strong relational integrity, good for CRM workflows and reporting.
- **Where used:** Primary system of record.
- **Considerations:** Use indexes, constraints, transactions; define backup strategy before production.

### Prisma ORM
- **What it does:** Schema, migrations, and typed database client.
- **Why selected:** Strong DX, type safety, migration workflow.
- **Where used:** Backend data access.
- **Considerations:** Review generated SQL/migrations; avoid N+1 queries; use transactions for multi-step writes.

## 5. AI

### OpenAI API
- **What it does:** LLM-powered text generation/summarization.
- **Why selected:** Supports Phase 3 AI features (lead summary, email draft, insights).
- **Where used:** Shared backend `AiClientService` used by the AI module, import mapping suggestions, and grounded email drafting.
- **Considerations:** Never expose keys to frontend; send minimum context; enforce permissions; label outputs; reject ungrounded output; require user confirmation before actions; handle timeouts/costs; mock in tests.

## 5.1 Import and Email Delivery

### CSV/XLSX parsing
- **Libraries:** `csv-parse` and `xlsx`, used only in the backend imports module.
- **Why selected:** Mature parsers for the two requested upload formats.
- **Considerations:** Enforce file size/row limits, stem cells safely, normalize headers, stage rows before writes, and never write invalid rows.

### Resend / SendGrid
- **What it does:** Sends transactional/marketing email over server-side HTTP APIs.
- **Why selected:** Provider choice is configurable through `EMAIL_PROVIDER`; keys stay on the API server.
- **Where used:** Email provider adapter, queue, campaign sends, webhook processing.
- **Considerations:** Verified sender required; consent and suppression rechecked at send time; dedupe keys, approval, rate limits, unsubscribe links, and webhook signature verification are mandatory.

## 6. Authentication & Security

### Auth strategy (to finalize in Phase 0 ADR)
- **Options:** Secure server-side sessions or JWT access/refresh in httpOnly cookies.
- **Recommended baseline:** Access + refresh tokens in httpOnly secure cookies.
- **Where used:** Auth module, guards, frontend session handling.
- **Considerations:** CSRF protection for cookie auth, token rotation/expiry, logout/invalidation.

### Password hashing
- **What it does:** Secure one-way password storage.
- **Why selected:** Protects credentials if DB is compromised.
- **Where used:** User creation/password reset/login verification.
- **Considerations:** Use Argon2id or bcrypt with strong parameters; never store plaintext.

### RBAC
- **What it does:** Role-based access control with record-scope rules.
- **Why selected:** Required for multi-role CRM security.
- **Where used:** Backend guards/services on all protected operations.
- **Considerations:** Centralize permission checks; test allow/deny cases.

## 7. Testing

### Jest
- **What it does:** Unit/integration test runner.
- **Why selected:** Common in Node/NestJS/TS ecosystems.
- **Where used:** Backend services, utilities, API integration tests; frontend unit tests where configured.
- **Considerations:** Keep tests deterministic; cover failure cases.

### API integration testing
- **What it does:** Verifies endpoints, DB, auth, validation together.
- **Where used:** NestJS API modules.
- **Considerations:** Use isolated test DB; seed/cleanup per test suite.

### Playwright
- **What it does:** Browser end-to-end testing.
- **Why selected:** Reliable E2E for critical workflows.
- **Where used:** Phase 1 demo journey and key UI flows.
- **Considerations:** Use synthetic data; run in CI for critical paths.

## 8. Development Tooling

### Git + GitHub
- **What it does:** Version control and collaboration.
- **Where used:** Source control, PRs, CI.
- **Considerations:** Small commits, no secrets, branch/PR workflow.

### ESLint
- **What it does:** Static linting for JS/TS.
- **Where used:** Frontend and backend.
- **Considerations:** Consistent rules; fail CI on lint errors.

### Prettier
- **What it does:** Code formatting.
- **Where used:** Frontend and backend.
- **Considerations:** Single formatting standard; avoid style churn.

### Environment variables
- **What it does:** Runtime configuration and secrets.
- **Where used:** Web/API/DB/AI/integration config.
- **Considerations:** `.env.example` tracked; real `.env` files ignored.

## 9. Alternatives / Decisions to Revisit

| Area | Current recommendation | Revisit when |
|---|---|---|
| Monorepo tooling | npm/pnpm workspaces | Phase 0 scaffolding |
| Auth | httpOnly cookie tokens | ADR/security review |
| Queue | Process-local in-memory queues for large imports and bulk email | Restart safety or multi-instance scale requires durable jobs |
| Cache | None (Phase 1) | Measured performance need |
| File storage | Uploaded files parsed in memory; no permanent object storage | File retention/attachments require object storage |
| Observability | Basic logs first | Staging/production rollout |
