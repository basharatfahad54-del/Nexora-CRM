# Nexora CRM — API Documentation

> **Status:** Partially implemented. Phase 1 auth, CRM, tasks, activities, dashboard, automation, and AI endpoints are implemented. Smart CSV/XLSX import, grounded AI email generation, consent-aware sending, campaigns, history, suppressions, and signed unsubscribe/webhook endpoints are implemented; advanced reporting, integrations, and enterprise phases remain planned.
> **Authoritative runtime spec:** Swagger/OpenAPI at `/api/docs`.  
> **Rule:** No endpoint below is implemented unless explicitly marked as `Implemented`.

## 1. API Overview

- **Style:** RESTful JSON API
- **Base URL (local):** `http://localhost:4000/v1`
- **Versioning:** URI-based (`/v1`)
- **Auth:** Secure httpOnly cookie (`nexora_access`) carrying a JWT access token
- **Content type:** `application/json`

## 2. Authentication

### Implemented mechanism
- `POST /auth/register` creates an account with the least-privileged `SALES_REP` role and signs the user in.
- `POST /auth/login` verifies credentials and sets the httpOnly `nexora_access` cookie.
- `POST /auth/logout` clears the cookie.
- `GET /auth/me` returns the current user profile.
- Protected endpoints require a valid session cookie.
- Login and registration are rate-limited; registration validates names, email addresses, and 12-72 byte passwords. New accounts are not email-verified and receive only Sales Representative permissions.

### Auth-related cookies (planned)
- Refresh token cookie (if used)
- `X-Request-Id` (optional correlation ID)

## 3. Authorization

- RBAC roles (Phase 1): `ADMIN`, `SALES_MANAGER`, `SALES_REP`.
- Record-scope rules (own/team/all) enforced server-side.
- Frontend visibility is not authorization.
- Every protected endpoint documents required permission/scope.

Implemented scope rule (single-workspace MVP):
- `ADMIN` and `SALES_MANAGER` can access all records.
- `SALES_REP` can access only records they own or are assigned.

## 4. Request Conventions

- JSON request bodies.
- Use UUIDs for resource IDs.
- Dates/times in ISO 8601 UTC (e.g., `2026-05-13T10:00:00Z`).

## 5. Response Conventions

### Success (single resource)
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "Example"
  }
}
```

### Success (list)
```json
{
  "success": true,
  "data": [ { "id": "uuid" } ],
  "meta": {
    "page": 1,
    "pageSize": 20,
    "total": 125,
    "totalPages": 7
  }
}
```

## 6. Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [ { "message": "email must be an email" } ],
    "path": "/v1/leads",
    "timestamp": "2026-05-13T10:00:00.000Z"
  }
}
```

### Standard status codes
| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Bad request / malformed input |
| 401 | Unauthenticated |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict (duplicate/state conflict) |
| 422 | Validation failed (if used) |
| 429 | Rate limited |
| 500 | Internal server error |

## 7. Pagination, Sorting, Filtering

### Query params (standard)
- `page` (default 1)
- `pageSize` (default 20, max 100)
- `sortBy` (field allowlist per endpoint)
- `sortOrder` (`asc` | `desc`)
- `search` (text search where supported)
- Resource-specific filters (e.g., `status`, `companyId`, `archived=true`)

## 8. Validation

- Server-side DTO validation for all inputs.
- Unknown/invalid enum values rejected.
- Invalid UUIDs are rejected by path validation.
- Email/phone/URL normalized where applicable.

## 9. Rate Limiting

Implemented:
- Auth login/registration: up to 60 requests per IP and 8 per normalized email per 15 minutes, tracked per API process.
- Email queue: `EMAIL_RATE_LIMIT_PER_MINUTE` (default 20) limits provider requests per API process for individual sends, campaigns, and retries.

Planned rate limits (tunable):
- Password reset: strict
- AI endpoints: per-user/workspace limits
- General API: standard workspace/user limit

The authentication limiter is in-memory and resets on process restart; deployments with multiple API replicas should use a shared rate-limit store.

## 10. Endpoint Catalog

### 10.1 Authentication (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| POST | `/auth/register` | Create a Sales Representative account and start a session | Public; new accounts cannot choose a role | Implemented |
| POST | `/auth/login` | Sign in with email/password | Public | Implemented |
| POST | `/auth/logout` | Sign out and clear session | Authenticated | Implemented |
| GET | `/auth/me` | Get current user profile | Authenticated | Implemented |

### 10.2 Users (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/users` | List users | Admin/Manager | Implemented |
| POST | `/users` | Create user | Admin | Implemented |
| PATCH | `/users/:id/status` | Activate/deactivate user | Admin | Implemented |

### 10.3 Companies (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/companies` | List/search/filter companies | Authenticated | Implemented |
| POST | `/companies` | Create company | Authenticated | Implemented |
| GET | `/companies/:id` | Get company detail | Authenticated | Implemented |
| GET | `/companies/:id/customer-360` | Get company and paginated related CRM records | Authenticated + record scope | Implemented |
| PATCH | `/companies/:id` | Update company | Authenticated | Implemented |
| POST | `/companies/:id/archive` | Archive company | Authenticated | Implemented |
| POST | `/companies/:id/restore` | Restore company | Authenticated | Implemented |

Company query params: `page`, `pageSize`, `sortBy` (`name|industry|createdAt|updatedAt`), `sortOrder`, `search`, `archived=true|false`.

Create company request:
```json
{ "name": "Acme Inc", "industry": "Software", "website": "https://acme.example", "phone": "+1-555-0100", "address": "1 Market St", "notes": "Key account" }
```

Customer 360 query params: `page` (default 1), `pageSize` (default 20, max 100). Each related collection uses the same page and page size. The response includes the company profile plus independently paginated `contacts`, `leads`, `deals`, `tasks`, and `activities`, each with `data` and `meta`.

The company must be visible to the requesting user. Admins and sales managers see all active related records. Sales representatives see only contacts/deals they own, leads assigned to them, and tasks assigned to them that are directly linked to the company or linked through a record in their scope. Activities are included only when directly linked to the visible company or one of those visible related records. Archived related records are excluded; response totals are permission-scoped.

### 10.4 Contacts (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/contacts` | List/search/filter contacts | Authenticated | Implemented |
| POST | `/contacts` | Create contact | Authenticated | Implemented |
| GET | `/contacts/:id` | Get contact detail | Authenticated | Implemented |
| PATCH | `/contacts/:id` | Update contact | Authenticated | Implemented |
| POST | `/contacts/:id/archive` | Archive contact | Authenticated | Implemented |
| POST | `/contacts/:id/restore` | Restore contact | Authenticated | Implemented |

Contact query params: `page`, `pageSize`, `sortBy` (`firstName|lastName|email|createdAt|updatedAt`), `sortOrder`, `search`, `companyId`, `archived=true|false`.

Create contact request:
```json
{ "firstName": "Jane", "lastName": "Doe", "email": "jane@example.com", "phone": "+1-555-0100", "jobTitle": "Account Executive", "companyId": "uuid", "notes": "Existing client" }
```

### 10.5 Teams (Phase 2+ / optional Phase 1 foundation)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/teams` | List teams | Admin/Manager | Planned |
| POST | `/teams` | Create team | Admin | Planned |
| PATCH | `/teams/:id` | Update team | Admin | Planned |
| POST | `/teams/:id/members` | Add team member | Admin/Manager | Planned |

### 10.6 Leads (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/leads` | List/search/filter leads | `leads:read` | Implemented |
| POST | `/leads` | Create lead | `leads:create` | Implemented |
| GET | `/leads/:id` | Get lead detail | `leads:read` + scope | Implemented |
| PATCH | `/leads/:id` | Update lead | `leads:update` + scope | Implemented |
| POST | `/leads/:id/archive` | Archive lead | `leads:archive` + scope | Implemented |
| POST | `/leads/:id/restore` | Restore lead | `leads:restore` + scope | Implemented |

### 10.7 Deals (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/deals` | List deals | `deals:read` | Implemented |
| POST | `/deals` | Create deal | `deals:create` | Implemented |
| GET | `/deals/:id` | Get deal detail | `deals:read` + scope | Implemented |
| PATCH | `/deals/:id` | Update deal | `deals:update` + scope | Implemented |
| PATCH | `/deals/:id/stage` | Change deal stage (records history) | `deals:update` + scope | Implemented |
| POST | `/deals/:id/archive` | Archive deal | `deals:archive` + scope | Implemented |
| POST | `/deals/:id/restore` | Restore deal | `deals:restore` + scope | Implemented |

### 10.8 Pipelines (Planned)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/pipelines` | List pipelines and stages | `pipelines:read` | Planned |
| POST | `/pipelines` | Create pipeline | Admin/Manager | Planned |
| PATCH | `/pipelines/:id` | Update pipeline | Admin/Manager | Planned |
| POST | `/pipelines/:id/stages` | Add stage | Admin/Manager | Planned |
| PATCH | `/pipelines/:id/stages/:stageId` | Update/reorder stage | Admin/Manager | Planned |

### 10.9 Tasks (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/tasks` | List tasks | `tasks:read` | Implemented |
| POST | `/tasks` | Create task | `tasks:create` | Implemented |
| GET | `/tasks/:id` | Get task detail | `tasks:read` + scope | Implemented |
| PATCH | `/tasks/:id` | Update task | `tasks:update` + scope | Implemented |
| PATCH | `/tasks/:id/complete` | Mark complete | `tasks:update` + scope | Implemented |
| PATCH | `/tasks/:id/cancel` | Cancel task | `tasks:update` + scope | Implemented |

### 10.10 Activities (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/activities` | List activities (filter by related record) | `activities:read` | Implemented |
| POST | `/activities` | Create activity/note | `activities:create` | Implemented |
| GET | `/activities/:id` | Get activity detail | `activities:read` + scope | Implemented |

### 10.11 Dashboard (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/dashboard/summary` | Permission-scoped dashboard metrics and lead status/source breakdowns | `dashboard:read` | Implemented |
| GET | `/dashboard/pipeline` | Pipeline summary | `dashboard:read` | Implemented |
| GET | `/dashboard/tasks` | Task summary | `dashboard:read` | Implemented |

### 10.12 Reports (Planned)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/reports/sales` | Sales performance report | `reports:read` | Planned (Phase 2+) |
| GET | `/reports/conversion` | Conversion report | `reports:read` | Planned (Phase 2+) |

### 10.13 Notifications (Planned)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/notifications` | List current user's notifications | Authenticated | Planned |
| PATCH | `/notifications/:id/read` | Mark notification read | Owner only | Planned |
| POST | `/notifications/read-all` | Mark all read | Owner only | Planned |

### 10.14 AI
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| POST | `/ai/leads/:id/summary` | Generate lead summary | `ai:use` + lead scope | Implemented |
| POST | `/ai/leads/:id/email-draft` | Generate sales email draft | `ai:use` + lead scope | Implemented |
| POST | `/ai/assistant/query` | Ask question over permitted CRM data | `ai:use` | Planned |

### 10.15 Automation (Phase 4)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/automations` | List workflows | Admin/Manager | Planned |
| POST | `/automations` | Create workflow | Admin | Planned |
| PATCH | `/automations/:id` | Update workflow | Admin | Planned |
| POST | `/automations/:id/publish` | Publish workflow | Admin | Planned |
| GET | `/automations/:id/executions` | Execution history | Admin/Manager | Planned |

### 10.16 Integrations (Phase 5+)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/integrations` | List integrations | Admin | Planned |
| POST | `/integrations/:provider/connect` | Start/connect provider | Admin | Planned |
| POST | `/webhooks/:provider` | Provider webhook receiver | Provider signature verified | Planned |

### 10.17 Settings
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/settings/profile` | Get current profile | Authenticated | Planned |
| PATCH | `/settings/profile` | Update profile | Authenticated | Planned |
| GET | `/settings/workspace` | Get workspace settings | Admin | Planned |
| PATCH | `/settings/workspace` | Update workspace settings | Admin | Planned |

### 10.18 Smart Import (Implemented)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| POST | `/imports/upload` | Multipart upload of CSV/XLSX; detects columns and stages preview rows | Authenticated + record scope | Implemented |
| GET | `/imports` | List import jobs with pagination | Authenticated + owner scope | Implemented |
| GET | `/imports/:id` | Get job, mapping, summary, and paginated staged rows | Authenticated + owner scope | Implemented |
| PATCH | `/imports/:id/mapping` | Correct/unignore columns and revalidate rows | Authenticated + owner scope | Implemented |
| POST | `/imports/:id/execute` | Execute approved rows with `resolutions` map | Authenticated + owner scope | Implemented |
| GET | `/imports/:id/errors` | Download invalid/failed rows as a report payload | Authenticated + owner scope | Implemented |

Upload fields: `file` (required, CSV/TXT/XLSX/XLS, max 10 MB, max 5,000 rows) and `target` (`LEAD`, `CONTACT`, or `COMPANY`; default `LEAD`). This is the only implemented multipart endpoint; all others use JSON.

Behavior:
- Headers are detected heuristically; unfamiliar headers can be sent to the shared server-side AI client for mapping suggestions and always require user review.
- Staged rows are validated for email, phone, required fields, file-level duplicates, and existing CRM duplicates. Invalid rows are never written.
- `resolutions` maps staged row IDs to `CREATE`, `UPDATE`, or `SKIP`. Execution uses a transaction and records an audit log.
- Jobs with more than 100 rows use a process-local in-memory queue; status is available on `GET /imports/:id`.

### 10.19 Email and Campaigns (Implemented behind provider configuration)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/email/status` | Provider/AI configuration status without exposing keys | Authenticated | Implemented |
| GET | `/email/recipients` | Search consented leads/contacts with `type`, `search` | Authenticated + record scope | Implemented |
| POST | `/email/generate` | Generate editable grounded draft from CRM facts | Authenticated + recipient scope | Implemented |
| POST | `/email/send` | Queue one email; requires `confirm: true` | Authenticated + recipient scope | Implemented |
| GET | `/email/campaigns` | List campaigns | Authenticated + creator scope | Implemented |
| POST | `/email/campaigns` | Create draft campaign and stage recipients | Authenticated + recipient scope | Implemented |
| GET | `/email/campaigns/:id` | Get campaign detail | Authenticated + creator scope | Implemented |
| GET | `/email/campaigns/:id/preview` | Personalized preview of first 25 recipients | Authenticated + creator scope | Implemented |
| PATCH | `/email/campaigns/:id` | Edit a draft campaign | Authenticated + creator scope | Implemented |
| POST | `/email/campaigns/:id/approve` | Approve a draft (Admin/Manager only) | Admin/Manager | Implemented |
| POST | `/email/campaigns/:id/send` | Queue approved campaign (Admin/Manager only) | Admin/Manager | Implemented |
| POST | `/email/campaigns/:id/cancel` | Cancel pending/queued campaign sends | Admin/Manager | Implemented |
| GET | `/email/messages` | Search message history with `status`, `search`, `campaignId` | Authenticated + creator scope | Implemented |
| POST | `/email/messages/:id/retry` | Requeue a failed message after rechecks | Authenticated + creator scope | Implemented |
| GET | `/email/templates` | List active/own templates | Authenticated | Implemented |
| POST | `/email/templates` | Create template | Authenticated | Implemented |
| PATCH | `/email/templates/:id` | Update template or active state | Owner/Admin/Manager | Implemented |
| POST | `/email/consent` | Grant or revoke marketing consent | Authenticated + recipient scope | Implemented |
| GET | `/email/suppressions` | List suppressed addresses | Authenticated | Implemented |
| POST | `/email/suppressions` | Add suppression (Admin/Manager) | Admin/Manager | Implemented |
| DELETE | `/email/suppressions/:email` | Remove suppression; consent still required | Admin/Manager | Implemented |
| GET | `/email/unsubscribe` | Public signed unsubscribe link (`token` query) | Public, signed token | Implemented |
| POST | `/email/webhooks/resend` | Resend/Svix delivery, bounce, and complaint events | Public, signature verified | Implemented |

Safety rules:
- Provider keys (`RESEND_API_KEY`, `SENDGRID_API_KEY`) and `EMAIL_FROM` are server-side only. Sending returns 503 with an actionable message until configured.
- AI drafts are grounded in CRM fields only. Output containing invented numbers or unsupported-claim patterns is rejected and replaced with a deterministic CRM-only draft.
- Every marketing body contains a signed unsubscribe link built from `APP_URL`/`NEXT_PUBLIC_APP_URL`.
- Consent, suppression, valid email, and campaign state are rechecked at generation, campaign creation, approval, queue time, and retry.
- Dedupe keys prevent the same one-off email on the same day and duplicate campaign messages. Provider webhook signatures and timestamps are verified; bounces/complaints suppress the address and revoke consent.
- Bulk sends are rate-limited per API process and use a process-local in-memory queue, not durable infrastructure.

## 11. Security Notes

- Never expose secrets in responses.
- Enforce auth/RBAC/scope on every protected endpoint.
- Validate and sanitize all inputs.
- Rate limit auth and AI endpoints.
- Use audit logging for sensitive operations.
- CORS allowlist configured by environment.

## 12. Change Management

- Update this document whenever endpoints are added/changed.
- Keep Swagger/OpenAPI as the runtime source of truth once backend exists.
- Mark endpoints as `Implemented` only after code + tests + docs are verified.
