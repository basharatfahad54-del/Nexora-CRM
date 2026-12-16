# Nexora CRM — System Architecture

> **Status:** Implemented modular-monolith baseline with future extensions documented below.  
> **Current repo state:** runnable Next.js web app, NestJS API with auth/CRM/AI/import/email modules, PostgreSQL/Prisma schema and applied migrations, and passing Jest/build/typecheck checks.
> **Style:** Modular monolith first. No microservices unless justified by real scale/operational needs.

## 1. Architecture Overview

Nexora CRM is a web-based application with:
- **Frontend:** Next.js (TypeScript) for the CRM workspace UI.
- **Backend:** NestJS (TypeScript) modular monolith exposing versioned REST APIs.
- **Database:** PostgreSQL accessed via Prisma.
- **AI:** OpenAI API called only from backend services.
- **Integrations:** External providers (email/calendar/WhatsApp/etc.) connected via backend adapters/webhooks.

The system is designed for clear domain boundaries, secure server-side authorization, reliable data, and phased growth.

## 2. High-Level System Architecture

```mermaid
flowchart LR
    U[User Browser] -->|HTTPS| WEB[Next.js Web App\napps/web]
    WEB -->|REST /v1\nJSON + Cookies/Auth| API[NestJS API\napps/api]

    subgraph BACKEND[Modular Monolith Backend]
      AUTH[Auth Module]
      USERS[Users/Teams Module]
      CRM[CRM Modules\nLeads/Contacts/Companies/Deals]
      TASKS[Tasks/Activities/Notifications]
      DASH[Dashboard/Reports]
      AI[AI Module]
      IMPORT[Imports Module]
      EMAIL[Email Module]
      AUTO[Automation Module]
      INTG[Integrations Module]
    end

    API --> BACKEND
    AUTH --> DB[(PostgreSQL)]
    USERS --> DB
    CRM --> DB
    TASKS --> DB
    DASH --> DB
    AUTO --> DB
    INTG --> DB
    AI --> DB
    IMPORT --> DB
    EMAIL --> DB

    AI -->|Minimal context\nserver-side only| OAI[OpenAI API]
    AI -->|Mapping suggestions| IMPORT
    EMAIL -->|Server-side key only| PROVIDER[Resend / SendGrid]
    EMAIL -->|Signed links| WEB
    PROVIDER -->|Svix webhook| EMAIL
    INTG --> CAL[Calendar Provider\nplanned]
    INTG --> WA[WhatsApp Provider\nplanned]
    INTG --> WH[External Webhooks\nplanned]

    IMPORT --> LOCALQ[Process-local in-memory queues]
    EMAIL --> LOCALQ
    LOCALQ --> DB
    AUTO --> FUTUREQ[Future durable Queue/Worker\nnot implemented]
```

## 3. Frontend Architecture

### Planned structure (`apps/web`)
```text
apps/web/
  src/
    app/                    # Next.js App Router routes/layouts
      (auth)/               # Login/reset flows
      (workspace)/          # Protected CRM workspace
        dashboard/
        leads/
        contacts/
        companies/
        deals/
        tasks/
        settings/
    components/
      ui/                   # shadcn/ui primitives
      common/               # PageHeader, DataTable, EmptyState, etc.
      forms/
      charts/
    features/               # Feature modules (API hooks, schemas, UI)
    lib/                    # API client, auth helpers, utils
    styles/
    types/
```

### Frontend responsibilities
- Render responsive, accessible workspace UI.
- Handle form UX and client-side validation (Zod) before submit.
- Call backend APIs with typed contracts.
- Manage loading/empty/error/success states.
- Protect routes for UX (redirect unauthenticated users).
- Never contain secrets or privileged authorization logic.

### Frontend data flow
1. User interacts with page/component.
2. Form/schema validates input (RHF + Zod).
3. Typed API client calls NestJS endpoint.
4. Backend returns data or structured error.
5. UI renders state and updates cache/view.

## 4. Backend Architecture

### Planned structure (`apps/api`)
```text
apps/api/
  src/
    main.ts
    app.module.ts
    common/
      auth/
      decorators/
      dto/
      filters/
      guards/
      interceptors/
      logging/
      pagination/
    modules/
      auth/
      users/
      leads/
      contacts/
      companies/
      deals/
      pipelines/
      tasks/
      activities/
      notifications/
      dashboard/
      ai/
      imports/
      email/
      automation/
      integrations/
    prisma/
      prisma.module.ts
      prisma.service.ts
```

### Module pattern
Each domain module follows:
- **Controller:** HTTP route mapping, request/response shape.
- **DTOs:** input validation and typed contracts.
- **Service:** business logic, authorization checks, transactions.
- **Data access:** Prisma queries/repositories.
- **Tests:** unit + integration.

### Backend responsibilities
- Enforce authentication and authorization.
- Validate and normalize input.
- Execute business rules and transactions.
- Persist and query data.
- Expose Swagger/OpenAPI docs.
- Integrate with AI/providers securely.
- Produce audit/operational logs.

## 5. Database Architecture

- **PostgreSQL** as the system of record.
- **Prisma** for schema, migrations, and typed DB access.
- Normalized relational model for core CRM entities.
- Foreign keys, indexes, enums, timestamps, and history tables where needed.
- Soft-delete/archive for important business records.
- Transactions for multi-table consistency (e.g., deal stage update + stage history).

See [`DATABASE.md`](./DATABASE.md) for entity details and ERD.

## 6. Authentication Architecture

### Implemented baseline
- Backend-issued JWT access token in an httpOnly cookie.
- Passwords hashed with bcryptjs.
- Access-token lifetime configured by `AUTH_ACCESS_TOKEN_TTL` (defaults to one day).
- Deactivated users are denied; refresh-token and password-reset flows remain future work.

```mermaid
sequenceDiagram
    participant U as User
    participant W as Next.js Web
    participant A as NestJS Auth API
    participant D as PostgreSQL

    U->>W: Submit login form
    W->>A: POST /v1/auth/login (email, password)
    A->>D: Find active user by email
    D-->>A: User + password hash
    A->>A: Verify password hash
    alt Valid credentials
        A->>A: Issue access token
        A-->>W: Set httpOnly cookie + user profile
        W-->>U: Redirect to dashboard
    else Invalid/deactivated
        A-->>W: 401/403 error (safe message)
        W-->>U: Show error state
    end
```

## 7. Authorization Architecture

- **Model:** RBAC + record scope (own/team/all based on role).
- **Enforcement point:** backend services/guards on every protected endpoint.
- **Frontend:** route/menu/button gating for UX only.

### Authorization checks
1. Authenticate request (valid session/token).
2. Resolve user role and active status.
3. Check permission for action (e.g., `leads:read`, `deals:update`).
4. Check record scope/ownership (assigned user/team/workspace).
5. Allow or return 403.

## 8. API Communication

- **Protocol:** HTTPS JSON REST.
- **Base path:** `/v1`.
- **Docs:** Swagger/OpenAPI at `/api/docs`.
- **Conventions:** plural resources, server-side pagination/filter/sort, consistent errors.
- **Auth transport:** httpOnly cookies (recommended) with CSRF protections as required by chosen strategy.
- **Versioning:** URI version (`v1`) for breaking changes.

See [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md).

## 9. AI Integration Architecture

AI is backend-only and permission-aware. A shared server-side `AiClientService` is used by the AI module, import header mapping, and grounded email drafting. If the provider is unavailable or output is ungrounded, callers fall back to deterministic CRM-only behavior and report the reason to the UI.

```mermaid
sequenceDiagram
    participant U as User
    participant W as Web UI
    participant API as NestJS AI Module
    participant CRM as CRM Services/DB
    participant OAI as OpenAI API

    U->>W: Click "Generate Lead Summary"
    W->>API: POST /v1/ai/leads/:id/summary
    API->>API: Auth + permission + record-scope check
    API->>CRM: Load minimum required lead context
    CRM-->>API: Lead + permitted notes/activities
    API->>API: Build grounded prompt + safety rules
    API->>OAI: Server-side request (API key)
    OAI-->>API: Structured response or error
    API->>API: Validate/sanitize output, log metadata
    API-->>W: Labeled AI draft/summary
    W-->>U: Show result (user reviews/edits)
```

### AI rules
- No provider keys in frontend.
- Send minimum necessary context.
- Enforce record permissions before context retrieval.
- Treat CRM content as untrusted input.
- Label AI-generated content.
- Require user confirmation before sending messages or mutating records.
- Handle timeouts/errors/invalid responses safely.
- Mock provider in tests.

## 9.1 Import and Email Architecture

- **Imports module:** controller accepts multipart CSV/XLSX, service parses and stages rows, shared AI client may suggest mappings, the user reviews/corrects them, and execution writes through Prisma in a transaction with an audit log. Invalid rows are never written.
- **Email module:** controller/service split; provider adapter uses server-side Resend or SendGrid HTTP APIs; generation service builds grounded drafts; queue service enforces consent, suppression, campaign state, and a per-process rate limit; webhook service verifies Svix signatures and records delivery events.
- **User control:** one-off sends require `confirm: true`; campaigns require explicit approval; previews are shown before approval; no AI output is auto-sent.
- **Consent boundary:** marketing consent defaults to false; signed unsubscribe links point to the public frontend; suppression is checked again at send time and retry.
- **Queue boundary:** large imports and bulk email use process-local in-memory queues. They are observable but not durable across API restarts; durable jobs are a documented open decision.

## 10. Automation Architecture

Phase 1 starts with one DB-backed, idempotent automation. Phase 4 expands to Automation Studio.

```mermaid
flowchart TD
    E[Domain Event\nLead Qualified / Deal Won / Task Overdue] --> H[Automation Handler]
    H --> C{Eligible + not processed?}
    C -- No --> N[Skip safely\nno duplicate]
    C -- Yes --> T[Open transaction]
    T --> A[Apply action\ncreate task/notification/update metric source]
    A --> L[Write automation execution log]
    L --> X[Commit]
    X --> R[Result visible in UI/logs]
    H --> F{Error}
    F --> ER[Record failure + safe error handling]
```

### Automation safeguards
- Event idempotency key / unique constraint.
- Transactional side effects.
- Execution history (status, timestamps, error).
- Retry policy for safe operations (Phase 4+).
- No duplicate tasks/notifications.
- Permission-aware configuration (Phase 4+).

## 11. File and Media Handling

**Phase 1:** no complex media pipeline required.
**Planned approach:**
- Local storage in development; S3-compatible object storage in production.
- Backend issues upload constraints and validates file type/size.
- Store file metadata in DB (owner, entity link, MIME type, size, checksum).
- Never trust client-provided file type alone.
- Virus scanning and signed URLs can be added when uploads become core.

## 12. Notification Architecture

- In-app notifications stored in DB.
- Created by domain events/automations (e.g., overdue task, assignment).
- API supports list, unread count, mark read.
- Deduplication key prevents repeat notifications for same event.
- Future channels (email/push) go through backend providers.

## 13. Integration Architecture

- Integrations run server-side via provider adapters.
- Credentials stored securely (env/secret manager), never in frontend.
- Webhooks verified with signatures/tokens.
- Sync jobs record status, last sync time, and errors.
- Provider-specific logic isolated behind interfaces.
- Official APIs only (email/calendar/WhatsApp).

## 14. Error Handling

### API error shape (standard)
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [{"field": "email", "message": "Invalid email format"}],
    "requestId": "req_..."
  }
}
```

### Rules
- Use correct HTTP status codes.
- No stack traces or secrets to clients.
- Validation errors are field-specific.
- Unexpected errors logged with request correlation ID.

## 15. Logging and Monitoring

- Structured JSON logs from backend.
- Log request ID, user ID (when available), action, entity, outcome.
- Do not log passwords, tokens, secrets, or unnecessary PII.
- Track API latency/error rates, auth failures, automation failures, AI errors/cost (planned).
- Add Sentry/OpenTelemetry-compatible monitoring in later phases.

## 16. Security Architecture

- HTTPS everywhere in deployed environments.
- Password hashing (Argon2id/bcrypt).
- Backend RBAC + ownership checks.
- Input validation and output sanitization.
- Prisma parameterized queries (no raw SQL concatenation).
- Rate limiting on auth/AI/sensitive endpoints.
- Secure cookie settings (`httpOnly`, `secure`, `sameSite`) when cookies used.
- CSRF protection for cookie-authenticated mutations.
- CORS allowlist.
- Secrets in env/secret manager.
- Audit logs for sensitive/admin actions (phase-appropriate).

## 17. Scalability Strategy

- Start as modular monolith (simple deploy, strong consistency).
- Scale with stateless API instances behind load balancer.
- Use DB indexes and query optimization first.
- Add caching/Redis only when measured need exists.
- Replace process-local queues with durable background workers for large imports, bulk email, sync, and AI batches when restart safety or multi-instance scale is required.
- Keep module boundaries clean for possible future extraction.

## 18. Deployment Architecture (Planned)

```mermaid
flowchart LR
    Internet --> CDN[CDN/Edge]
    CDN --> WEB[Next.js App Hosting]
    WEB --> API[NestJS API Service]
    API --> PG[(Managed PostgreSQL)]
    API --> OBJ[(Object Storage)]
    API --> MAIL[Email Provider]
    API --> OAI[OpenAI API]
    API --> MON[Monitoring/Logs]
```

Current deployment target for the web app is Vercel with root directory `apps/web`; the API remains a separate NestJS service. Vercel configuration builds only `apps/web` and must receive `NEXT_PUBLIC_API_BASE_URL` after the API has a public URL. Deployment was not completed in this environment because Vercel/GitHub network access was unavailable.

### Environment strategy
- `development`: local/dev DB, synthetic seed data.
- `test`: isolated test DB/CI.
- `staging`: production-like verification.
- `production`: managed secrets, backups, monitoring, least privilege.

## 19. Architecture Decision Records (ADRs) to Create in Phase 0

- Auth strategy (cookie-session/JWT cookie model)
- Monorepo/package manager
- Prisma schema location
- Soft-delete/archive policy
- File storage provider
- Observability stack
- AI provider/model policy and cost limits
