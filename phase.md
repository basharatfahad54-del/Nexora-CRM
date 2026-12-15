# Nexora CRM — Product Blueprint, Development Roadmap & Implementation Specification

**Document:** `phase.md`  
**Product:** Nexora CRM  
**Version:** 2.0  
**Status:** Consolidated product-planning baseline  
**Purpose:** Single source of truth for product vision, functional scope, architecture, phased delivery, security, quality standards, and release criteria.

> **Planning rule:** A feature appearing in this document does not mean it exists in the codebase. Track every feature as `Not started`, `In progress`, `Blocked`, or `Complete`. Mark it complete only after end-to-end implementation and testing.

---

## 1. Product Vision

### 1.1 Product definition

Nexora CRM is an AI-assisted customer relationship management and sales operations platform. Its long-term ambition is to support the customer lifecycle in one coherent product:

- Lead generation, capture, qualification, assignment, and conversion.
- Contact, company, and account relationship management.
- Sales pipelines, deal execution, forecasting, and revenue analysis.
- Tasks, activities, communication history, and team collaboration.
- Email, calendar, calling, SMS, and approved messaging integrations.
- Rule-based and visual workflow automation.
- AI-assisted sales work, grounded account intelligence, and evaluated predictive models.
- Marketing campaigns, attribution, customer lifecycle journeys, and nurture.
- Customer support inboxes, ticketing, and service analytics.
- Reporting, search, administration, security, and multi-tenant SaaS operations.

Nexora may learn from the usability and breadth of products such as HubSpot, Salesforce, Pipedrive, Zoho CRM, Attio, and Freshsales. These are references, not templates to copy. Nexora must retain a coherent product identity and avoid accumulating disconnected features.

### 1.2 Product principles

1. Build a reliable CRM before building a platform of loosely connected features.
2. Deliver complete user journeys, not placeholder screens or disconnected APIs.
3. Preserve the original single-workspace assignment as the first release target.
4. Design for future multi-tenancy without making it an MVP prerequisite.
5. Use a modular monolith first; extract services only for demonstrated operational or scaling needs.
6. Keep core CRM data relational and strongly constrained.
7. Enforce authorization on the server and in every data access path.
8. Make automation and background processing observable, retryable, and idempotent.
9. Ground AI output in authorized evidence; distinguish facts, inference, and uncertainty.
10. Treat predictions as decision support, not unquestionable truth.
11. Protect customer data, consent, integration credentials, and communication content.
12. Add infrastructure only when a phase needs it.

---

## 2. Scope, Baseline, and Status Rules

### 2.1 Original assignment requirements — preserve as mandatory MVP scope

The original project is a CRM for **one business/workspace**. The required end-to-end outcomes are:

- Admin and Sales Representative roles.
- Secure login/logout, secure password hashing, and protected routes/endpoints.
- Backend role and record-ownership enforcement.
- Lead create, view, update, archive, search, filtering, and server-side pagination.
- Contacts and companies linked to relevant leads and deals.
- Deals with value, expected close date, assigned representative, stages, and stage history.
- Follow-up tasks and activity notes.
- Dashboard metrics calculated from persisted records, including a date filter.
- AI lead summary based on saved CRM context.
- Editable AI-generated sales email subject and body; sending is not automatic.
- One basic duplicate-safe rule-based automation.
- Server-side validation, database migrations, seed data, automated tests, API documentation, and setup instructions.

The assignment's optional improvements include Kanban, lead scoring, additional automation, notifications, CSV import/export, and richer reporting. These are valuable but must not delay the required workflow.

### 2.2 Long-term capabilities

The broader product scope adds full communication history, configurable pipelines, lead capture, advanced scoring, revenue forecasting, email/calendar synchronization, calling and messaging, workflow studio, outbound webhooks, RAG account copilot, ML-based conversion/churn/deal-risk predictions, marketing attribution, support ticketing, real-time collaboration, custom fields, audit history, multi-tenancy, advanced RBAC, and SaaS billing.

### 2.3 Status vocabulary

| Status | Meaning |
|---|---|
| Not started | No implementation beyond planning |
| In progress | Implementation is underway but acceptance criteria are not all met |
| Blocked | Work cannot proceed because of a documented dependency or decision |
| Complete | Implementation, tests, security checks, and documentation meet acceptance criteria |

Do not infer implementation status from roadmap text. Audit source code, migrations, tests, and runtime behavior before making status claims.

---

## 3. Product Modules and Functional Requirements

### 3.1 Contact, company, and account management

**MVP**
- Centralized contacts with name, email, phone, and notes.
- Company records with name, website, and optional industry.
- Relationships between contacts, companies, leads, and deals.
- Search, filters, sorting, pagination, and record detail pages.

**Expanded**
- Social profile URLs and additional business profile attributes where appropriate.
- Chronological interaction timeline for emails, calls, meetings, tasks, notes, and support tickets.
- Duplicate detection, merge preview, conflict resolution, and merge audit history.
- Custom properties and relationship fields.
- Account-level summaries, ownership, teams, and lifecycle status.

**Acceptance**
- Relationships remain consistent when records are edited, archived, converted, or merged.
- Users see only records they are authorized to access.
- Merge operations are transactional, reviewable, and recoverable where practical.

### 3.2 Lead management and capture

**MVP**
- Lead creation, detail, update, archive, search, filters, owner, source, status, priority, and notes.
- Suggested statuses: New, Contacted, Qualified, Converted, Lost.
- Suggested priorities: Low, Medium, High.
- Lead detail includes associated activities and deals.

**Expanded**
- Website forms, landing pages, chatbots, and supported advertising/social lead sources.
- Lead qualification, assignment rules, routing, territory/team assignment, and conversion tracking.
- Engagement events such as form submissions, page visits, email interactions, and meetings where tracking is consented to and technically supported.
- Duplicate lead detection and controlled conversion to contact/company/deal.
- Lead scoring with visible contributing factors and score history.

**Acceptance**
- External capture endpoints validate and rate-limit submissions, resist spam, and record source/consent metadata.
- Conversion avoids accidental duplicate contacts or companies.
- Scores are explainable and never silently replace human ownership decisions.

### 3.3 Sales pipeline and deal management

**MVP**
- Deal create, view, update, and archive.
- Deal title, estimated value, expected close date, stage, assigned representative, and links to lead/contact/company.
- Stage history.
- Initial stages: New Opportunity, In Discussion, Proposal, Negotiation, Won, Lost.
- A table view is sufficient for the MVP.

**Expanded**
- Visual Kanban board with validated drag-and-drop stage changes.
- Multiple configurable pipelines and stage probabilities.
- Deal amount, currency, probability, products/line items where needed, competitors, loss reasons, and close details.
- Inactivity indicators, next-step tracking, reminders, and escalation.
- Weighted pipeline, forecast categories, revenue forecasting, win/loss analysis, and sales-cycle analytics.

**Acceptance**
- Stage changes are authorized, validated, and recorded with actor and timestamp.
- Forecast definitions and assumptions are visible; won revenue is not double-counted.
- Kanban changes remain consistent under concurrent updates.

### 3.4 Tasks, activities, and interaction history

**MVP**
- Tasks linked to leads, contacts, or deals.
- Title, optional description, due date, assignee, and status.
- Pending, Completed, and Cancelled statuses.
- Upcoming and overdue task views.
- Activity notes on leads and deals.

**Expanded**
- Calls, meetings, emails, notes, and other interaction types in a unified chronological timeline.
- Task reminders, recurring tasks, follow-up suggestions, and escalation.
- Meeting outcomes, call dispositions, action items, and links to source recordings/transcripts where permitted.
- Timeline filters and incremental history loading.

**Acceptance**
- Timeline entries preserve source, actor, timestamp, and relevant associations.
- Internal-only notes cannot be exposed through customer-facing channels or integrations.

### 3.5 Dashboard, reporting, and analytics

**MVP**
- Total leads and status breakdown.
- Open deal count and open pipeline value.
- Won deal value for a selected date range.
- Pending and overdue tasks.
- Basic per-representative summary.
- At least one date filter.
- Metrics must be calculated from persisted data, not hardcoded values.

**Expanded**
- Lead and deal conversion rates.
- Average deal size and sales-cycle duration.
- Revenue and activity by representative/team.
- Pipeline coverage, weighted pipeline, forecast vs. actual, win/loss reasons.
- Lead-source and campaign performance.
- Customer acquisition and lifecycle metrics.
- Custom reports, saved views, exports, and scheduled report delivery.

**Acceptance**
- Metric definitions, time zones, currency handling, date windows, and attribution assumptions are documented.
- Reports respect record permissions and export permissions.
- Dashboard totals reconcile with underlying records.

### 3.6 AI sales assistance — mandatory assignment capability

- Generate a concise lead summary from saved lead data and relevant notes.
- Provide follow-up considerations without inventing facts.
- Allow regeneration.
- Generate an editable email subject and body using authorized CRM context.
- Do not send email automatically.
- Call the AI provider from the backend; never expose provider keys in the browser.
- Validate structured output and handle empty, malformed, timed-out, or failed responses.
- Minimize personal data sent to providers.
- AI output must not modify CRM records or trigger consequential actions without user confirmation.

---

## 4. Communication Hub and Integrations

### 4.1 Email and calendar

- Gmail and Outlook account connections through provider-approved OAuth2 flows.
- Two-way synchronization only to the extent supported by provider APIs and granted scopes.
- Google Calendar and Microsoft Calendar integration where supported.
- Email templates, contact/deal association, and communication timeline.
- Email open/click tracking only where lawful, configured, and supported; document limitations.
- Incoming messages and calendar events may create or update CRM activities after deduplication and user-configured rules.

### 4.2 Calling, SMS, and messaging

- Click-to-call and VoIP provider integrations.
- Call logging, dispositions, notes, and recordings only where provider support and applicable consent/law permit.
- SMS through an approved provider such as Twilio.
- WhatsApp Business through approved business APIs and templates/policy requirements.
- Shared conversation timeline and contact association.

### 4.3 Integration engineering requirements

- Provider-specific OAuth scopes, consent screens, token refresh, revocation, and disconnect flows.
- Encrypt tokens and secrets at rest; never log credentials.
- Verify inbound webhook signatures and timestamps.
- Handle provider rate limits, retries, outages, pagination, and API version changes.
- Prevent duplicate messages/events and define conflict resolution.
- Maintain sync cursors, execution logs, and user-visible error states.
- Support disconnect, data export, and deletion/retention workflows.
- Document exactly which features are supported by each provider; do not promise unsupported capabilities.

**Acceptance:** Users can connect/disconnect providers; synchronized records are associated correctly; sync failures are visible and recoverable; permissions and consent are respected.

---

## 5. Event-Driven Automation and Workflow Studio

### 5.1 Initial automation

Implement one database-backed rule for the MVP, for example:
- When a lead becomes Qualified, create a follow-up task; or
- When a deal becomes Won, update the relevant reporting state; or
- When a task becomes overdue, create an in-app notification.

The rule must be duplicate-safe and tested under repeated event delivery.

### 5.2 Advanced workflow engine

- Domain events for lead, contact, company, deal, task, ticket, campaign, and communication changes.
- Visual node-based workflow builder using React Flow.
- Triggers, conditions, branches, delays, schedules, and multiple actions.
- Workflow draft, validation, activation/deactivation, versioning, and rollback.
- Actions may include task creation, assignment, notifications, approved email sequences, field updates, webhook calls, and integration actions.
- Execution history, step-level diagnostics, cancellation, retry, and failure recovery.
- Human approval for consequential actions such as sending external messages, changing ownership, or modifying high-value deals.

**Example:** When a deal above $10,000 enters Negotiation, notify the sales manager, create a follow-up task, and prepare (not automatically execute) an approved document-signature draft.

### 5.3 Background processing

Introduce durable asynchronous processing when required. Redis + BullMQ is the default candidate for Node/NestJS jobs. Do not add BullMQ, Celery, and Temporal together by default. If Python AI workloads need their own worker queue, document why and define clear ownership.

Every job should define:
- Stable job identity and idempotency key.
- Retry policy, backoff, maximum attempts, and timeout.
- Dead-letter handling and operator replay.
- Cancellation behavior and execution logs.
- Metrics, tracing/correlation IDs, and alerting.
- Tenant and actor context where applicable.

### 5.4 Outbound webhooks

Potential events:
`lead.created`, `lead.updated`, `contact.created`, `company.updated`, `deal.created`, `deal.stage_changed`, `deal.won`, `task.completed`, `ticket.created`.

Requirements:
- Tenant-specific subscriptions when multi-tenancy is introduced.
- HMAC-signed deliveries, documented signature verification, timestamp/replay protection, and secret rotation.
- Versioned payload envelope and event IDs.
- Delivery history, exponential-backoff retries, dead-letter handling, and manual redelivery.
- Idempotency guidance for receivers.
- Endpoint validation, disablement, and test delivery.

**Acceptance:** Workflow definitions validate before activation; executions and webhook deliveries are observable; retries do not create duplicate effects.

---

## 6. AI and Machine Learning Platform

### 6.1 Architecture boundary

Keep NestJS as the primary CRM API, business-rule layer, and authorization boundary. Python/FastAPI is a future specialized service for embeddings, document processing, retrieval, model inference, or training when those workloads justify a separate runtime. The browser must not bypass NestJS authorization to access private CRM data.

### 6.2 RAG-powered Account Copilot

Potential authorized sources:
- Email threads.
- Call transcripts and permitted recordings metadata.
- Meeting notes.
- PDF contracts and approved documents.
- Support tickets.
- CRM activities and notes.
- Other explicitly connected account documents.

Capabilities:
- Natural-language questions about an account or deal.
- Account and deal summaries.
- Customer objection and blocker discovery.
- Retrieval of previous commitments and next steps.
- Follow-up recommendations.
- Semantic search with citations to source records.
- Answers such as: “What were the main blockers on Acme Corp’s last three calls?”

Requirements:
- Tenant-aware and record-permission-aware indexing and retrieval.
- Source metadata, provenance, timestamps, and links to source records.
- Document parsing, chunking, embedding model/version tracking, and re-indexing.
- Deletion propagation when source records are deleted or access is revoked.
- Retrieval filters, context limits, and source freshness handling.
- Prompt-injection defenses: retrieved content is untrusted data, not instructions.
- No cross-tenant or unauthorized-record retrieval.
- Audit logging for sensitive AI access.
- Evaluation sets for retrieval relevance, groundedness, citation correctness, and refusal when evidence is missing.
- Data minimization and provider retention/training policy review.

Start with PostgreSQL + pgvector if it meets retrieval and operational needs. Consider Qdrant or a managed vector service only after measured requirements justify the additional system.

### 6.3 Predictive lead scoring, churn, and deal risk

Potential predictions:
- Lead conversion probability and prioritization.
- Account health and churn risk.
- Deal win probability and risk indicators.
- Sales forecast assistance.

Candidate tools include Scikit-learn and XGBoost. Do not train a model until there is sufficient, representative, lawfully usable historical data and reliable outcome labels.

For every model, document:
- Intended prediction and decision supported.
- Training labels, feature definitions, time windows, and data lineage.
- Leakage prevention and train/validation/test strategy.
- Baseline comparison and relevant metrics/calibration.
- Model version, training date, prediction timestamp, and confidence/limitations.
- Drift monitoring, retraining criteria, and rollback.
- Explainability where practical, human override, and fairness/privacy review.

Engagement features such as email opens, page visits, and ticket frequency may be incomplete, noisy, or unavailable. Use only signals with an appropriate legal basis and user consent where required. Do not claim accuracy without evaluation or automatically make consequential decisions based only on predictions.

### 6.4 Email, call, and meeting intelligence

- Summaries of authorized emails, calls, and meetings.
- Structured extraction of action items, dates, objections, commitments, and risks.
- Follow-up task suggestions.
- Suggested CRM field or deal-stage updates.
- Schema-validated JSON outputs with source references and confidence/uncertainty.
- Human confirmation before applying important updates or sending communications.
- Provenance in audit history.

**Acceptance:** AI answers cite authorized records; retrieval respects permissions; AI failures do not break core CRM; predictions are evaluated/versioned; proposed changes are validated and confirmed appropriately.

---

## 7. Marketing and Customer Lifecycle

- Website lead capture forms and embedded forms.
- Landing-page and chatbot integrations.
- Social advertising integrations where supported.
- Campaign records and campaign-to-lead/contact/deal relationships.
- Original and latest lead source tracking where useful.
- Campaign touchpoints with timestamps.
- Email marketing integration or approved sending infrastructure.
- Customer lifecycle segments and nurture workflows.
- Marketing-to-sales handoff and engagement analytics.
- Campaign performance linked to qualified leads and closed revenue.

Attribution requirements:
- Define first-touch, last-touch, and/or multi-touch models explicitly.
- Distinguish impressions, clicks, conversions, qualified leads, and closed revenue.
- Make attribution assumptions visible; attribution does not prove causation.
- Respect consent, unsubscribe, suppression lists, and applicable privacy rules.
- Keep source history where needed for auditability.

**Acceptance:** Campaign/source relationships are traceable, results can be compared with sales outcomes, and consent preferences are respected.

---

## 8. Customer Support and Service Management

- Shared support inbox and ticket creation.
- Ticket assignment, ownership, priorities, statuses, tags, and categories.
- Customer/company association and links to deals.
- Internal notes separated from customer-visible replies.
- Customer replies through supported channels.
- Response and resolution time tracking; optional SLA policies.
- Support dashboards, customer feedback, and escalation workflows.
- AI-assisted ticket summaries and reply drafts, with human review.

**Acceptance:** Tickets have a complete lifecycle, link to correct customer records, protect internal notes, respect permissions, and calculate service metrics using documented definitions.

---

## 9. Collaboration, Search, and User Experience

### 9.1 Real-time collaboration

- WebSocket/Socket.IO updates for Kanban and relevant record changes.
- Real-time notifications.
- Presence indicators and active-viewer avatars.
- Record editing indicators where useful.
- Optimistic UI updates with server reconciliation.
- Reconnection, stale-state handling, and conflict resolution.

All real-time channels must enforce the same authorization and tenant boundaries as REST APIs. Presence must not reveal restricted record names or details.

### 9.2 Command palette and navigation

- Global Cmd+K / Ctrl+K command palette.
- Permission-aware fuzzy search across contacts, companies, leads, deals, activities, and notes.
- Quick actions such as creating a task or logging a call.
- Keyboard navigation, accessible labels, and clear empty/error states.

### 9.3 Custom fields and configurable data

Support admin-defined fields for approved CRM objects:
- Text, number, currency, date, boolean, dropdown, multi-select, URL, email, and phone.
- Future advanced types may include formulas and relationships after validation and permission semantics are defined.
- Field-level validation, visibility, permissions, filtering, and sorting where supported.
- Metadata versioning and documented API representation.

Use a hybrid schema: core entities, relationships, and frequently queried attributes remain relational; JSONB or a dedicated custom-field model supports genuinely dynamic properties. Use GIN or other indexes based on measured query patterns. Do not put every attribute into JSONB or promise arbitrary formulas before defining safe evaluation semantics.

### 9.4 Search and performance

Start with PostgreSQL full-text search and `pg_trgm` fuzzy matching. Keep search permission-aware and support pagination, limits, and indexed query paths. Consider Meilisearch or Elasticsearch only when measured scale or relevance requirements exceed PostgreSQL capabilities. Do not promise fixed sub-50ms response times without representative benchmarks.

### 9.5 Design direction

Nexora should feel like a premium, modern, compact SaaS product:
- Clean, professional, easy to scan, with clear hierarchy.
- Comfortable but efficient spacing; avoid oversized cards and excessive whitespace.
- Consistent components, icons, and interaction patterns.
- Useful tables, filters, search, and responsive layouts.
- Accessible controls and keyboard navigation.
- Minimal clutter, subtle borders, and restrained shadows.
- Build a stable light theme first; add dark theme when the design system is ready.

Suggested typography:
| UI element | Size |
|---|---:|
| Page heading | 22–26 px |
| Section heading | 17–20 px |
| Card heading | 14–16 px |
| Body text | 14–15 px |
| Table text | 13–14 px |
| Secondary labels | 12–13 px |

---

## 10. Enterprise SaaS, Security, and Operations

### 10.1 Multi-tenancy — deliberate later expansion

The initial assignment is single-workspace. Introduce multi-tenancy only after the core product and migration strategy are stable.

Future requirements:
- Organizations/workspaces and memberships.
- Tenant ownership on all tenant-scoped records.
- Tenant-specific settings, users, integrations, workflows, files, and AI indexes.
- Tenant-aware data retention, export, deletion, and billing.
- Explicit tenant context in requests, jobs, events, caches, and logs.

Evaluate PostgreSQL Row-Level Security (RLS) alongside backend authorization. Use transaction-scoped tenant context and test connection-pool behavior. RLS is defense in depth, not a replacement for application authorization.

### 10.2 Roles and permissions

MVP roles:
- Admin.
- Sales Representative.

Potential later roles:
- Super Admin.
- Organization Admin.
- Manager.
- Sales Representative.
- Support Agent.
- Read Only.

Future permissions may be resource-, team-, ownership-, and field-level. Example: restrict revenue fields from selected roles. Enforce permissions consistently in API reads/writes, search, exports, background jobs, AI retrieval, WebSockets, and integrations.

### 10.3 Audit logs and history

Use protected append-only audit records for important mutations. Capture:
- Organization/tenant where applicable.
- Actor and request/correlation ID.
- Record type and ID.
- Action and changed field names.
- Old/new values where appropriate and safe.
- Timestamp and source (UI, API, automation, integration).

Define retention, access, redaction, and export policies. Do not log passwords, tokens, secrets, or unnecessary sensitive content. Audit logs support investigation but do not by themselves establish SOC 2, GDPR, or other compliance.

### 10.4 Operational readiness

- Structured logs, correlation IDs, metrics, traces, error monitoring, and health checks.
- Database backup and restore testing.
- Data retention, export, and deletion procedures.
- Rate limiting, abuse protection, and secure file handling.
- Dependency scanning and vulnerability management.
- Capacity and performance tests before scale claims.
- Incident response, deployment, rollback, and disaster recovery documentation.
- Secrets management and environment separation.
- Monitoring for queues, webhook deliveries, sync jobs, and AI provider failures.

### 10.5 SaaS commercial capabilities

When commercially ready, evaluate:
- Subscription plans, trials, billing integration, and lifecycle.
- Feature entitlements and plan limits.
- Usage metering for seats, storage, AI, automation, and integrations.
- Billing administration, invoices, and payment failure handling.
- Tenant-level usage visibility and fair-use controls.

---

## 11. Recommended Architecture and Technology

### 11.1 Core architecture

| Layer | Recommended technology | Responsibility |
|---|---|---|
| Frontend | Next.js, React, TypeScript | CRM interface |
| UI | Tailwind CSS, shadcn/ui | Design system |
| Workflow UI | React Flow | Visual workflow editor when Phase 4 arrives |
| Core backend | NestJS, TypeScript, REST | CRM API, business rules, authorization |
| Database | PostgreSQL | Relational CRM data and transactions |
| ORM | Prisma | Data access and migrations |
| API docs | Swagger / OpenAPI | API contract |
| Testing | Jest or equivalent; Playwright where useful | Unit, integration, browser tests |

### 11.2 Future supporting technologies

| Capability | Candidate | Adoption guidance |
|---|---|---|
| AI/ML service | Python, FastAPI | Separate service only when specialized workloads justify it |
| LLM | OpenAI API or approved provider | Backend-mediated; review privacy and retention |
| Vector retrieval | PostgreSQL + pgvector | Preferred starting point if sufficient |
| Alternative vector store | Qdrant or managed service | Only for demonstrated requirements |
| Background jobs | Redis + BullMQ | Add when durable asynchronous jobs are needed |
| Real-time | WebSockets / Socket.IO | Add for collaboration and live updates |
| Search | PostgreSQL FTS + pg_trgm | Start inside PostgreSQL |
| External services | Gmail, Outlook, calendar, Twilio, WhatsApp Business | Provider-approved APIs and documented limits |

Keep NestJS as the primary CRM API and authorization boundary. Do not introduce a second backend, multiple vector databases, multiple queues, or multiple search engines without a clear operational reason. Do not make Docker, Kubernetes, microservices, or enterprise infrastructure MVP prerequisites unless the actual deployment environment requires them.

### 11.3 Logical module boundaries

These are modules within the application, not a mandate to create microservices:

- Auth, Users, Permissions, Organizations (future).
- Leads, Contacts, Companies, Deals.
- Tasks, Activities, Dashboard, Reports.
- AI, Search, Automations, Integrations.
- Communications, Marketing, Support.
- Audit, Notifications, Billing (future).

---

## 12. Phased Development Roadmap

The phases are ordered to protect the original assignment and minimize dependency risk. Advanced architecture must not delay the required single-workspace MVP.

### Phase 0 — Foundation and project audit

**Objective:** Establish a maintainable and accurately documented baseline.

Deliverables:
- Inspect repository, existing documentation, source, package files, environment examples, and database schema.
- Confirm actual frontend/backend/database stack; do not replace technologies without evidence.
- Repository structure, coding conventions, and environment-based configuration.
- PostgreSQL, Prisma, migrations, and seed data.
- Shared UI design system and API conventions.
- Swagger/OpenAPI, structured logging, error handling, and test commands.
- Local development and setup documentation.

**Acceptance:** A developer can run the project from documented instructions; migrations and seeds work; secrets are not committed; tests and commands are documented.

### Phase 1 — Core CRM MVP (single workspace)

**Objective:** Complete the original required sales workflow.

Deliverables:
- Authentication, Admin/Sales Representative roles, secure sessions/tokens, password hashing.
- Backend authorization and record-ownership checks.
- Lead CRUD/archive, search, filters, pagination, and detail page.
- Contacts and companies with relational links.
- Deals, stages, expected close date, value, owner, and stage history.
- Tasks, due dates, upcoming/overdue views, and activity notes.
- Database-driven dashboard and date filter.
- AI lead summary and editable sales email draft.
- One duplicate-safe basic automation.
- Validation, consistent API errors, transactions, tests, seeds, migrations, API docs, setup guide.

**Acceptance:** A user can sign in, manage leads and related contacts/companies, progress a deal, record follow-up work, view accurate dashboard metrics, generate an AI summary and editable email draft, and observe one automation working without duplicate effects.

### Phase 2 — Sales productivity and CRM depth

**Objective:** Improve pipeline visibility, data quality, and sales prioritization.

Deliverables:
- Kanban deal board and configurable stages/pipelines.
- Deal inactivity indicators and richer stage history.
- Weighted pipeline and basic revenue forecasting.
- Lead scoring with explainable factors (initially rules-based if historical data is insufficient).
- Lead assignment/routing improvements.
- Duplicate detection and record merge workflow.
- Cmd+K / Ctrl+K command palette and global permission-aware search.
- Expanded interaction timeline.
- Conversion and sales trend analytics.
- CSV import/export with validation and error reporting.
- Admin-defined custom fields with hybrid relational/JSONB or metadata-backed design.

**Acceptance:** Scores and forecasts expose assumptions; search/custom fields respect permissions; imports report row-level errors; merges preserve relationships and audit history.

### Phase 3 — Communication hub and integrations

**Objective:** Centralize customer communication and reduce manual data entry.

Deliverables:
- Gmail and Outlook OAuth connections.
- Email synchronization where provider APIs permit.
- Contact/deal email history and templates.
- Google/Microsoft calendar synchronization where supported.
- Meeting activity creation and sync.
- Click-to-call/VoIP integration.
- SMS integration.
- WhatsApp Business integration through approved APIs.
- Shared communication timeline and sync diagnostics.

**Acceptance:** Users can connect/disconnect supported accounts; records associate correctly; provider errors, rate limits, and sync conflicts are visible and recoverable.

### Phase 4 — Event-driven automation and workflow studio

**Objective:** Move from one basic rule to configurable automation.

Deliverables:
- Domain event definitions and event delivery.
- React Flow visual workflow builder.
- Triggers, conditions, branches, schedules, delays, and actions.
- Workflow versioning, validation, activation, and execution history.
- Durable queue infrastructure (Redis + BullMQ when justified).
- Retries, idempotency, dead-letter handling, cancellation, and monitoring.
- In-app/external notifications and escalation workflows.
- Outbound signed webhooks with versioned payloads and delivery logs.
- Approved automated follow-up sequences.

**Acceptance:** Invalid workflows cannot activate; execution and webhook delivery are observable; retries are safe and do not duplicate side effects.

### Phase 5 — AI intelligence platform

**Objective:** Evolve basic AI drafting into grounded account intelligence and evaluated predictions.

Deliverables:
- AI service boundary; introduce FastAPI only if justified.
- Document ingestion for authorized email, transcript, PDF, ticket, and CRM content.
- pgvector-based embeddings and retrieval initially, if adequate.
- RAG Account Copilot with citations and permission-aware retrieval.
- Email/call/meeting summaries and structured action extraction.
- Suggested task/field updates with user confirmation.
- Predictive lead scoring, account health/churn risk, and deal-risk models when data is sufficient.
- Model evaluation, versioning, drift monitoring, and human override.

**Acceptance:** Copilot answers cite permitted source records; unauthorized content is never retrieved; model performance is measured and documented; AI failures do not interrupt core CRM.

### Phase 6 — Marketing and customer lifecycle

**Objective:** Connect acquisition and campaign activity to sales outcomes.

Deliverables:
- Website forms, landing-page and chatbot capture.
- Supported advertising/social lead integrations.
- Campaign management and touchpoint tracking.
- Attribution models and campaign revenue reporting.
- Lifecycle segments, nurture journeys, and marketing-to-sales handoff.
- Consent, unsubscribe, and suppression management.

**Acceptance:** Campaign relationships and source history are traceable; reports document attribution assumptions; consent is enforced.

### Phase 7 — Customer support and service management

**Objective:** Extend Nexora through post-sale customer support.

Deliverables:
- Shared support inbox and ticket lifecycle.
- Assignment, priority, status, tags, and categories.
- Customer/company/deal relationships.
- Internal notes and customer replies.
- Response/resolution tracking and optional SLAs.
- Support dashboards and customer feedback.
- AI-assisted ticket summaries/reply drafts with review.

**Acceptance:** Tickets have a complete lifecycle, protect internal notes, respect permissions, and calculate service metrics consistently.

### Phase 8 — Collaboration, multi-tenant enterprise SaaS, and scale

**Objective:** Prepare for multiple organizations, larger teams, and commercial operation.

Deliverables:
- Organizations/workspaces, memberships, tenant-scoped data, settings, and integrations.
- PostgreSQL RLS plus backend authorization and tenant-isolation tests.
- Advanced RBAC, team/record/field-level permissions.
- Append-only audit logs and protected audit search.
- WebSocket collaboration, presence, live Kanban, and conflict handling.
- Advanced permission-aware search and performance tuning.
- Backup/restore, monitoring, incident response, deployment/rollback, retention, and deletion processes.
- Subscription plans, usage metering, entitlements, and billing when commercially ready.

**Acceptance:** Tenant isolation is tested at API, database, jobs, search, AI, export, and real-time layers; permissions are consistent; audit records are protected; recovery procedures are tested.

---

## 13. Cross-Phase Non-Functional Requirements

### Security and privacy
- Secure password hashing and session/token handling.
- Protected frontend routes and backend endpoints.
- Backend role, ownership, and tenant checks as applicable.
- Input validation, normalization, output encoding, and safe file handling.
- No secrets, stack traces, or unnecessary sensitive data exposed to clients.
- Synthetic demo data in development.
- Secure integration tokens and webhook secrets.
- Data minimization, consent, retention, export, and deletion policies.
- Tests for unauthorized access to another user's or tenant's records.
- Rate limiting and abuse protection on authentication, capture, AI, and webhook endpoints.

### Reliability
- Transactions for related database changes.
- Idempotent background jobs and event consumers.
- Provider timeout and rate-limit handling.
- Bounded retries, dead-letter handling, and useful failure logs.
- Core CRM remains usable when optional AI or integrations are unavailable.
- Reconciliation paths for missed or delayed provider events.

### Performance
- Server-side pagination for major lists.
- Index frequently filtered and joined fields.
- Avoid unbounded queries and unbounded histories.
- Monitor slow database operations.
- Load large histories and documents incrementally.
- Set explicit search, upload, job, and AI retrieval limits.
- Benchmark with representative data before making performance claims.

### Testing
- Unit tests for business rules.
- API integration tests.
- Authentication, role, ownership, and tenant-isolation tests as applicable.
- Validation and error-path tests.
- Automation idempotency, retry, and failure tests.
- AI provider failure and output-validation tests.
- RAG permission, citation, and prompt-injection tests.
- Integration synchronization and webhook signature tests.
- Browser tests for critical user journeys.
- Load/performance tests before scale claims.
- Backup restoration and recovery exercises before production readiness claims.

---

## 14. Definition of Done

A feature is complete only when:
1. User-facing behavior works end to end.
2. Backend authorization and validation are implemented.
3. Database constraints and relationships are correct.
4. Loading, empty, success, and error states are handled.
5. Relevant tests pass.
6. Permission boundaries are tested.
7. API and database documentation are updated.
8. Logging and failure handling are adequate.
9. The feature works at supported screen sizes and is accessible.
10. Documentation accurately reflects implementation status.

For integrations and AI, also verify provider failure handling, data minimization, consent, safe retries, provenance, and confirmation behavior. A design, placeholder screen, API stub, or documentation entry is not completion.

---

## 15. Implementation Task Template

Use this template when converting roadmap items into engineering tasks:

```text
[ ] Feature name
    Phase:
    Priority: Required / High / Medium / Low
    Status: Not started / In progress / Blocked / Complete
    Business outcome:
    Dependencies:
    Frontend work:
    Backend work:
    Database work:
    API changes:
    Integration/provider dependencies:
    Security and privacy considerations:
    Observability:
    Tests:
    Acceptance criteria:
    Documentation updates:
```

---

## 16. Decisions Requiring Evidence or Approval

Do not silently make these decisions in advance:
- Confirm the actual repository stack and existing implementation before changing architecture.
- Decide when a separate FastAPI service is justified.
- Select a vector store only after retrieval needs and costs are evaluated.
- Select one queue/orchestration strategy based on job requirements.
- Select email, calendar, telephony, SMS, and WhatsApp providers based on supported regions, APIs, costs, and consent requirements.
- Define retention, recording, tracking, and data residency policies with appropriate review.
- Define model evaluation thresholds before predictive scores influence workflows.
- Decide when to introduce multi-tenancy and how existing records will migrate.
- Define billing provider, plans, and entitlements when commercial requirements are known.

---

## 17. Final Product Direction

Build Nexora in this order:

1. Complete the dependable single-workspace CRM and original assignment requirements.
2. Improve sales productivity with pipeline intelligence, search, custom fields, and reporting.
3. Connect customer communications.
4. Add reliable event-driven automation and webhooks.
5. Add grounded AI account intelligence and evaluated predictive assistance.
6. Extend into marketing and customer support.
7. Introduce collaboration, multi-tenancy, enterprise administration, and billing when the product is ready.

**Build a dependable CRM first, then add intelligence, automation, integrations, and enterprise scale without compromising data quality, security, usability, or reliability.**
