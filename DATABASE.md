# Nexora CRM — Database Documentation

> **Status:** Core CRM schema plus smart-import and email/campaign schema are implemented; advanced segmentation, inbox sync, workflow, and enterprise entities remain planned.
> **Source of truth:** [`apps/api/prisma/schema.prisma`](./apps/api/prisma/schema.prisma)  
> **DB:** PostgreSQL 16 | **ORM:** Prisma 6

## 1. Database Overview

Nexora CRM uses PostgreSQL as the relational system of record. The data model supports secure multi-user CRM operations: leads, contacts, companies, deals, tasks, activities, and notifications.

### Design goals
- Strong relational integrity (foreign keys, constraints)
- Traceable business history (timestamps, stage history)
- Secure ownership/scoping (user/team ownership fields)
- Efficient list/report queries (indexes)
- Safe evolution (Prisma migrations)

## 2. Data Modeling Principles

- Normalize core business entities; denormalize only when measured need exists.
- Use explicit enums for controlled statuses/priorities.
- Use UUID primary keys (`id`) for all entities.
- Use `created_at` and `updated_at` on all business tables.
- Use `created_by_id` / `updated_by_id` where actor tracking matters.
- Prefer soft-delete/archive (`archived_at`, `archived_by_id`) for core records.
- Store monetary values as `amount` + `currency_code` (ISO 4217). Use `Decimal` for amounts.
- Store timestamps in UTC (`timestamptz`).
- Use transactions for multi-record state changes.

## 3. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Tables | snake_case plural | `leads`, `deal_stage_history` |
| Columns | snake_case | `assigned_to_id`, `created_at` |
| Primary key | `id` (UUID) | `id` |
| Foreign keys | `<entity>_id` | `company_id` |
| Indexes | `idx_<table>_<columns>` | `idx_leads_status` |
| Unique constraints | `uq_<table>_<columns>` | `uq_users_email` |
| Enums | snake_case or Prisma enum | `lead_status` |

## 4. Primary Keys, Foreign Keys, Relationships

- **PK:** UUID for every table.
- **FKs:** enforced at DB level with appropriate `ON DELETE` behavior.
- **Typical delete behavior:**
  - User-owned records: restrict delete when referenced; use deactivation/archive.
  - Optional links: `SET NULL` where business-safe.
  - Child history rows (e.g., stage history): `CASCADE` from parent deal only when explicitly approved; prefer retain.

## 5. Indexing Strategy

Add indexes for:
- Foreign keys (`owner_id`, `assigned_to_id`, `company_id`, `deal_id`, etc.)
- Filter/sort fields (`status`, `stage_id`, `created_at`, `due_at`, `archived_at`)
- Customer 360 relation queries (company/archive/created timestamp, activity relation/occurred timestamp, task relation IDs)
- Search fields (email/name via appropriate index type; start with btree + `lower()` where needed)
- Unique business constraints (user email)

## 6. Constraints & Data Integrity

- NOT NULL on required fields.
- CHECK constraints for non-negative amounts.
- Unique user email (normalized lowercase).
- Enum constraints for status/priority/source.
- FK constraints for relationships.
- Prevent invalid stage transitions via service logic + DB history records.

## 7. Soft Deletion / Archiving

Core records (`leads`, `contacts`, `companies`, `deals`, `tasks`) use archive fields:
- `archived_at` (nullable)
- `archived_by_id` (nullable FK to users)

Default list queries exclude archived records unless explicitly requested.

## 8. Transactions

Use DB transactions for:
- Deal stage change + stage history insert + activity log
- Lead conversion flows (lead status + deal/contact/company links)
- Automation execution + side effect + execution log
- Bulk operations (all-or-nothing per batch where appropriate)

## 9. Migration Strategy

- Prisma Migrate for schema changes.
- Every schema change gets a migration committed to source control.
- No edits to applied migrations.
- Review SQL for destructive changes.
- Use expand/contract for breaking changes.
- CI runs `prisma migrate deploy`/validation on clean DB.

## 10. Seeding Strategy

The development seed uses deterministic IDs and synthetic `.example` contact data for repeatable local runs:
- Development admin and sales representative
- Three sample companies with linked contacts and leads
- A default pipeline, sample deals, tasks, and activity history
- Demo leads and contacts with explicit marketing consent for local email workflow testing
- Production execution is refused by the seed script

No real personal data. No production secrets.

## 11. Core Entity Relationship Diagram (Phase 1)

```mermaid
erDiagram
    USERS ||--o{ LEADS : owns
    USERS ||--o{ CONTACTS : owns
    USERS ||--o{ COMPANIES : owns
    USERS ||--o{ DEALS : owns
    USERS ||--o{ TASKS : assigned
    USERS ||--o{ ACTIVITIES : creates
    USERS ||--o{ NOTIFICATIONS : receives

    COMPANIES ||--o{ CONTACTS : has
    COMPANIES ||--o{ DEALS : related
    CONTACTS ||--o{ DEALS : related
    LEADS ||--o{ DEALS : converts_to
    LEADS ||--o{ TASKS : relates
    CONTACTS ||--o{ TASKS : relates
    COMPANIES ||--o{ TASKS : relates
    DEALS ||--o{ TASKS : relates

    LEADS ||--o{ ACTIVITIES : relates
    CONTACTS ||--o{ ACTIVITIES : relates
    COMPANIES ||--o{ ACTIVITIES : relates
    DEALS ||--o{ ACTIVITIES : relates

    PIPELINES ||--o{ PIPELINE_STAGES : contains
    PIPELINES ||--o{ DEALS : used_by
    PIPELINE_STAGES ||--o{ DEALS : current_stage
    DEALS ||--o{ DEAL_STAGE_HISTORY : has
    PIPELINE_STAGES ||--o{ DEAL_STAGE_HISTORY : from_to
    USERS ||--o{ DEAL_STAGE_HISTORY : changed_by

    USERS {
      uuid id PK
      string name
      string email UK
      string password_hash
      enum role
      boolean is_active
      datetime created_at
      datetime updated_at
    }
    LEADS {
      uuid id PK
      string name
      string email
      string phone
      string company_name
      enum source
      enum status
      enum priority
      uuid assigned_to_id FK
      text notes
      datetime archived_at
      datetime created_at
      datetime updated_at
    }
    COMPANIES {
      uuid id PK
      string name
      string website
      string industry
      string phone
      text notes
      uuid owner_id FK
      datetime archived_at
      datetime created_at
      datetime updated_at
    }
    CONTACTS {
      uuid id PK
      string first_name
      string last_name
      string email
      string phone
      string job_title
      uuid company_id FK
      uuid owner_id FK
      text notes
      datetime archived_at
      datetime created_at
      datetime updated_at
    }
    DEALS {
      uuid id PK
      string title
      uuid lead_id FK
      uuid company_id FK
      uuid contact_id FK
      uuid pipeline_id FK
      uuid stage_id FK
      decimal amount
      string currency_code
      date expected_close_date
      uuid owner_id FK
      enum status
      datetime archived_at
      datetime created_at
      datetime updated_at
    }
    PIPELINES {
      uuid id PK
      string name
      boolean is_default
      datetime created_at
      datetime updated_at
    }
    PIPELINE_STAGES {
      uuid id PK
      uuid pipeline_id FK
      string name
      int position
      boolean is_won
      boolean is_lost
      datetime created_at
      datetime updated_at
    }
    DEAL_STAGE_HISTORY {
      uuid id PK
      uuid deal_id FK
      uuid from_stage_id FK
      uuid to_stage_id FK
      uuid changed_by_id FK
      datetime changed_at
      text note
    }
    TASKS {
      uuid id PK
      string title
      text description
      datetime due_at
      enum status
      uuid assigned_to_id FK
      uuid lead_id FK
      uuid contact_id FK
      uuid company_id FK
      uuid deal_id FK
      datetime completed_at
      datetime archived_at
      datetime created_at
      datetime updated_at
    }
    ACTIVITIES {
      uuid id PK
      enum type
      text body
      uuid actor_id FK
      uuid lead_id FK
      uuid contact_id FK
      uuid company_id FK
      uuid deal_id FK
      datetime occurred_at
      datetime created_at
    }
    NOTIFICATIONS {
      uuid id PK
      uuid user_id FK
      enum type
      string title
      text body
      string entity_type
      uuid entity_id
      datetime read_at
      string dedupe_key UK
      datetime created_at
    }
```

## 12. Phase 1 Entity Definitions (Planned)

### 12.1 `users`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar(100) | Required |
| email | varchar(255) | Required, unique, stored lowercase |
| password_hash | varchar(255) | Required |
| role | enum | `ADMIN`, `SALES_MANAGER`, `SALES_REP` (Phase 1) |
| is_active | boolean | Default true; deactivated users cannot sign in |
| last_login_at | timestamptz | Nullable |
| created_at/updated_at | timestamptz | Required |

**Indexes:** `uq_users_email`, index on `role`, `is_active`.

### 12.2 `leads`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar(150) | Required |
| email | varchar(255) | Optional, normalized |
| phone | varchar(50) | Optional |
| company_name | varchar(150) | Optional (free text) |
| company_id | UUID FK -> companies.id | Optional normalized link |
| source | enum | Website/Referral/Social/Campaign/Import/Manual/Other |
| status | enum | New/Contacted/Qualified/Converted/Lost |
| priority | enum | Low/Medium/High |
| assigned_to_id | UUID FK -> users.id | Optional/required by policy |
| notes | text | Optional |
| archived_at/archived_by_id | timestamptz/UUID | Soft archive |
| created_by_id/updated_by_id | UUID FK -> users.id | Audit |
| created_at/updated_at | timestamptz | Required |

**Indexes:** status, priority, source, assigned_to_id, company_id, created_at, `lower(email)`.

### 12.3 `companies`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar(200) | Required |
| website | varchar(255) | Optional |
| industry | varchar(100) | Optional |
| phone | varchar(50) | Optional |
| address | text/json | Optional (simple in Phase 1) |
| owner_id | UUID FK -> users.id | Optional |
| notes | text | Optional |
| archived fields |  | |
| created/updated + actor fields |  | |

**Indexes:** name, owner_id, archived_at.

### 12.4 `contacts`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| first_name/last_name | varchar(100) | Required (or single name; finalize in Phase 0) |
| email | varchar(255) | Optional |
| phone | varchar(50) | Optional |
| job_title | varchar(120) | Optional |
| company_id | UUID FK -> companies.id | Optional |
| owner_id | UUID FK -> users.id | Optional |
| notes | text | Optional |
| archived/actor/timestamps |  | |

**Indexes:** company_id, owner_id, `lower(email)`.

### 12.5 `pipelines`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| name | varchar(100) | Required |
| is_default | boolean | One default pipeline |
| created_at/updated_at | timestamptz | |

### 12.6 `pipeline_stages`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| pipeline_id | UUID FK | Required |
| name | varchar(100) | Required |
| position | int | Required, unique per pipeline |
| is_won | boolean | Default false |
| is_lost | boolean | Default false |
| created_at/updated_at | timestamptz | |

**Constraints:** unique `(pipeline_id, position)`; not both won and lost.

### 12.7 `deals`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| title | varchar(200) | Required |
| lead_id | UUID FK -> leads.id | Optional |
| company_id | UUID FK -> companies.id | Optional |
| contact_id | UUID FK -> contacts.id | Optional |
| pipeline_id | UUID FK -> pipelines.id | Required |
| stage_id | UUID FK -> pipeline_stages.id | Required |
| amount | decimal(14,2) | Optional/required by policy; >= 0 |
| currency_code | char(3) | Required when amount present |
| expected_close_date | date | Optional |
| owner_id | UUID FK -> users.id | Optional |
| status | enum | `OPEN`, `WON`, `LOST` (derived/consistent with stage) |
| notes | text | Optional |
| archived/actor/timestamps |  | |

**Indexes:** owner_id, stage_id, pipeline_id, status, expected_close_date, created_at.

### 12.8 `deal_stage_history`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| deal_id | UUID FK -> deals.id | Required |
| from_stage_id | UUID FK -> pipeline_stages.id | Nullable (initial) |
| to_stage_id | UUID FK -> pipeline_stages.id | Required |
| changed_by_id | UUID FK -> users.id | Required |
| changed_at | timestamptz | Required |
| note | text | Optional |

**Indexes:** deal_id + changed_at desc.

### 12.9 `tasks`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| title | varchar(200) | Required |
| description | text | Optional |
| due_at | timestamptz | Optional |
| status | enum | Pending/Completed/Cancelled |
| priority | enum | Optional (Phase 2+) |
| assigned_to_id | UUID FK -> users.id | Required |
| related entity FKs | UUID nullable | lead/contact/company/deal |
| completed_at | timestamptz | Nullable |
| archived/actor/timestamps |  | |

**Indexes:** assigned_to_id, status, due_at, related FKs.

### 12.10 `activities`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| type | enum | note/call/meeting/email/task/system (controlled) |
| subject | varchar(200) | Optional |
| body | text | Optional/required by type |
| actor_id | UUID FK -> users.id | Nullable for system |
| related entity FKs | UUID nullable | lead/contact/company/deal |
| occurred_at | timestamptz | Required |
| created_at | timestamptz | Required |

**Indexes:** related FKs + occurred_at desc.

### 12.11 `notifications`
| Field | Type | Notes |
|---|---|---|
| id | UUID PK | |
| user_id | UUID FK -> users.id | Required |
| type | varchar/enum | e.g., TASK_OVERDUE, LEAD_ASSIGNED |
| title | varchar(200) | Required |
| body | text | Optional |
| entity_type/entity_id | varchar/UUID | Optional link |
| read_at | timestamptz | Nullable |
| dedupe_key | varchar(255) | Unique nullable/required for idempotent events |
| created_at | timestamptz | Required |

**Indexes:** user_id + read_at + created_at desc; unique dedupe_key.

## 13. Implemented Import and Email Entities

Applied migration: `apps/api/prisma/migrations/20261216082138_add_smart_import_email/migration.sql`.

### New enums

| Enum | Values |
|---|---|
| `ImportJobStatus` | `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED` |
| `ImportRowStatus` | `VALID`, `INVALID`, `DUPLICATE`, `IMPORTED`, `SKIPPED`, `FAILED` |
| `ImportResolution` | `CREATE`, `UPDATE`, `SKIP` |
| `ImportTarget` | `LEAD`, `CONTACT`, `COMPANY` |
| `EmailTemplateType` | `INTRODUCTION`, `FOLLOW_UP`, `PRODUCT_INQUIRY`, `MEETING_REQUEST`, `CUSTOM` |
| `EmailTone` | `PROFESSIONAL`, `FRIENDLY`, `CONCISE` |
| `CampaignStatus` | `DRAFT`, `APPROVED`, `SENDING`, `SENT`, `PARTIALLY_SENT`, `FAILED`, `CANCELLED` |
| `CampaignRecipientStatus` | `PENDING`, `QUEUED`, `SENT`, `DELIVERED`, `BOUNCED`, `FAILED`, `SKIPPED` |
| `EmailMessageStatus` | `QUEUED`, `SENT`, `DELIVERED`, `BOUNCED`, `FAILED`, `COMPLAINED` |
| `EmailEventType` | `DELIVERED`, `BOUNCE`, `COMPLAINT`, `OPEN`, `CLICK`, `REPLY` |
| `SuppressionReason` | `UNSUBSCRIBED`, `BOUNCE`, `COMPLAINT`, `MANUAL` |

### 13.1 Consent fields on `leads` and `contacts`

| Field | Type | Notes |
|---|---|---|
| `marketing_consent` | boolean | Not null, default `false`; sending requires explicit opt-in |
| `consent_updated_at` | timestamptz | Nullable; set when consent changes |
| `unsubscribed_at` | timestamptz | Nullable; non-null blocks sending |

### 13.2 `import_jobs`
Stores upload metadata, detected mapping, column names, AI-suggested flag, row counts, processing status, actor, timestamps, and failure reason. Indexed by `(created_by_id, created_at)` and `(status, created_at)`.

### 13.3 `import_rows`
Stores raw and normalized row JSON, validation status/errors, chosen resolution, target type, duplicate link, resulting entity link, and failure reason. Unique on `(import_job_id, row_number)`; indexed by `(import_job_id, status)`.

### 13.4 `email_templates`
Stores named subject/body templates with type, tone, description, active flag, creator, and timestamps. Indexed by `(created_by_id, is_active)`.

### 13.5 `email_campaigns`
Stores campaign name, status, recipient type, optional template/tone/subject/body, creator and approver, scheduled/sent timestamps, recipient/sent/failed/skipped counts, and failure reason. Indexed by `(created_by_id, created_at)` and `(status, created_at)`.

### 13.6 `email_campaign_recipients`
Stores staged recipients with personalization JSON, status, dedupe key, skip reason, provider id, sent timestamp, and error. Unique `dedupe_key`; indexed by `(campaign_id, status)` and `email`.

### 13.7 `email_messages`
Stores every queued/sent message with campaign/recipient/CRM links, sender and recipient addresses, subject/body, status, unique `dedupe_key`, provider id, error, and sent/delivered/bounced timestamps. Indexed by dedupe key, `(campaign_id, created_at)`, `(to_email, created_at)`, and `(status, created_at)`.

### 13.8 `email_events`
Append-only provider events with type, payload JSON, and occurrence timestamp. Indexed by `(message_id, occurred_at)`.

### 13.9 `email_suppressions`
Stores normalized suppressed email addresses with reason, source, and creation timestamp. Enforced by service logic at generation, approval, queue time, and retry.

### 13.10 `audit_logs`
Stores actor, action, entity type/id, metadata JSON, IP address, and timestamp for import and email state changes.

## 14. Future Planned Entities (Not Implemented)

| Area | Entities (planned) | Phase |
|---|---|---|
| Auth/RBAC expansion | roles, permissions, role_permissions, sessions/refresh_tokens, password_resets | Phase 1+ |
| Teams | teams, team_members | Phase 1/2 |
| AI | ai_requests, ai_outputs, ai_feedback | Phase 3 |
| Automation | automation_workflows, workflow_triggers, workflow_actions, automation_executions | Phase 4 |
| Communication | email_accounts, conversations, call_logs, meeting_logs | Phase 5 |
| Marketing/Support | segments, campaign_members, tickets, ticket_comments | Phase 6 |
| Platform | custom_fields, custom_field_values, integrations, webhooks, webhook_deliveries, api_keys | Phase 7 |
| Enterprise | workspaces/tenants, subscriptions, invoices/usage, feature_entitlements | Phase 8 |

## 15. Data Integrity Rules

- No orphaned records for required relationships.
- User deactivation does not delete historical records.
- Stage history and provider email events are append-only.
- Automation/notification/email dedupe keys prevent duplicate side effects.
- Marketing consent defaults to false; suppression and unsubscribe checks are enforced before delivery.
- All enum values validated at API and DB layers.
- Currency codes use ISO 4217.
- Access to rows is filtered by backend authorization rules.

## 16. Open Decisions

- UUID vs cuid (recommend UUID).
- Single `name` vs `first_name/last_name` for leads/contacts.
- Address modeling (simple text vs structured JSON).
- Hard delete policy (admin-only, limited) vs archive-only.
- Multi-tenancy `workspace_id` introduction strategy (plan early for Phase 8).
- Durable queue storage for large imports and bulk email; current queues are process-local and in-memory.
