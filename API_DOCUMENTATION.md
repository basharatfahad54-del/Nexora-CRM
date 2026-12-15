# Nexora CRM — API Documentation

> **Status:** Planned API contract (no backend implemented yet).  
> **Authoritative runtime spec (when implemented):** Swagger/OpenAPI at `/api/docs`.  
> **Rule:** No endpoint below is implemented unless explicitly marked as `Implemented`. Currently all endpoints are **Planned**.

## 1. API Overview

- **Style:** RESTful JSON API
- **Base URL (local planned):** `http://localhost:4000/api/v1`
- **Versioning:** URI-based (`/api/v1`)
- **Auth:** Secure cookie-based session/JWT strategy (finalized in Phase 0 ADR)
- **Content type:** `application/json`

## 2. Authentication

### Planned mechanism
- Login returns authenticated session (recommended: httpOnly secure cookies for access/refresh tokens).
- Protected endpoints require valid auth.
- Deactivated users are denied.
- Password reset flow is enabled when email infrastructure is available.

### Auth-related headers/cookies (planned)
- Cookies: `nexora_session` (name configurable), refresh cookie (if used)
- CSRF protection header for cookie-authenticated mutations (if required by chosen strategy)
- `X-Request-Id` (optional correlation ID)

## 3. Authorization

- RBAC roles (Phase 1): `ADMIN`, `SALES_MANAGER`, `SALES_REP`.
- Record-scope rules (own/team/all) enforced server-side.
- Frontend visibility is not authorization.
- Every protected endpoint documents required permission/scope.

## 4. Request Conventions

- JSON request bodies.
- Use UUIDs for resource IDs.
- Dates/times in ISO 8601 UTC (e.g., `2026-05-13T10:00:00Z`).
- Use `snake_case` or `camelCase` consistently in implementation (finalize in Phase 0; examples below use `camelCase`).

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
    "totalPages": 7,
    "sortBy": "createdAt",
    "sortOrder": "desc"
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
    "details": [
      { "field": "email", "message": "Email must be valid" }
    ],
    "requestId": "req_abc123"
  }
}
```

### Standard status codes
| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 204 | No content (optional) |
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
- Resource-specific filters (e.g., `status`, `ownerId`, `stageId`, `from`, `to`)

## 8. Validation

- Server-side DTO validation for all inputs.
- Unknown/invalid enum values rejected.
- Invalid UUIDs return 400/404 as defined.
- Email/phone/URL normalized where applicable.

## 9. Rate Limiting

Planned rate limits (tunable):
- Auth endpoints: strict (e.g., 5-10/min/IP)
- Password reset: strict
- AI endpoints: per-user/workspace limits
- General API: standard workspace/user limit

## 10. Endpoint Catalog (Planned)

### 10.1 Authentication
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| POST | `/auth/login` | Sign in with email/password | Public | Planned |
| POST | `/auth/logout` | Sign out and clear session | Authenticated | Planned |
| POST | `/auth/refresh` | Refresh access session/token | Authenticated (refresh) | Planned |
| GET | `/auth/me` | Get current user profile | Authenticated | Planned |
| POST | `/auth/forgot-password` | Request password reset | Public | Planned |
| POST | `/auth/reset-password` | Reset password with token | Public | Planned |

**POST `/auth/login` request**
```json
{ "email": "admin@nexora.local", "password": "StrongPassword123!" }
```
**Response**
```json
{ "success": true, "data": { "user": { "id": "uuid", "name": "Admin", "role": "ADMIN" } } }
```
**Errors:** 400 validation, 401 invalid credentials, 403 deactivated user, 429 rate limited.

### 10.2 Users
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/users` | List users | Admin/Manager (scoped) | Planned |
| POST | `/users` | Create user | Admin | Planned |
| GET | `/users/:id` | Get user details | Admin/Manager (scoped) | Planned |
| PATCH | `/users/:id` | Update user | Admin | Planned |
| PATCH | `/users/:id/status` | Activate/deactivate user | Admin | Planned |

**POST `/users` request**
```json
{ "name": "Sales Rep One", "email": "rep1@nexora.local", "role": "SALES_REP", "temporaryPassword": "TempPass123!" }
```

### 10.3 Teams (Phase 2+ / optional Phase 1 foundation)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/teams` | List teams | Admin/Manager | Planned |
| POST | `/teams` | Create team | Admin | Planned |
| PATCH | `/teams/:id` | Update team | Admin | Planned |
| POST | `/teams/:id/members` | Add team member | Admin/Manager | Planned |

### 10.4 Leads
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/leads` | List/search/filter leads | `leads:read` | Planned |
| POST | `/leads` | Create lead | `leads:create` | Planned |
| GET | `/leads/:id` | Get lead detail | `leads:read` + scope | Planned |
| PATCH | `/leads/:id` | Update lead | `leads:update` + scope | Planned |
| POST | `/leads/:id/archive` | Archive lead | `leads:archive` + scope | Planned |
| POST | `/leads/:id/restore` | Restore lead | `leads:restore` + scope | Planned |

**GET `/leads` query params:** `page,pageSize,sortBy,sortOrder,search,status,priority,source,assignedToId,archived`
**POST `/leads` request**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "phone": "+1-555-0100",
  "companyName": "Acme Inc",
  "source": "WEBSITE",
  "status": "NEW",
  "priority": "HIGH",
  "assignedToId": "uuid",
  "notes": "Requested demo"
}
```

### 10.5 Contacts
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/contacts` | List contacts | `contacts:read` | Planned |
| POST | `/contacts` | Create contact | `contacts:create` | Planned |
| GET | `/contacts/:id` | Get contact detail | `contacts:read` + scope | Planned |
| PATCH | `/contacts/:id` | Update contact | `contacts:update` + scope | Planned |
| POST | `/contacts/:id/archive` | Archive contact | `contacts:archive` + scope | Planned |
| POST | `/contacts/:id/restore` | Restore contact | `contacts:restore` + scope | Planned |

### 10.6 Companies
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/companies` | List companies | `companies:read` | Planned |
| POST | `/companies` | Create company | `companies:create` | Planned |
| GET | `/companies/:id` | Get company detail | `companies:read` + scope | Planned |
| PATCH | `/companies/:id` | Update company | `companies:update` + scope | Planned |
| POST | `/companies/:id/archive` | Archive company | `companies:archive` + scope | Planned |
| POST | `/companies/:id/restore` | Restore company | `companies:restore` + scope | Planned |

### 10.7 Deals
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/deals` | List deals | `deals:read` | Planned |
| POST | `/deals` | Create deal | `deals:create` | Planned |
| GET | `/deals/:id` | Get deal detail | `deals:read` + scope | Planned |
| PATCH | `/deals/:id` | Update deal | `deals:update` + scope | Planned |
| PATCH | `/deals/:id/stage` | Change deal stage (records history) | `deals:update` + scope | Planned |
| POST | `/deals/:id/archive` | Archive deal | `deals:archive` + scope | Planned |
| POST | `/deals/:id/restore` | Restore deal | `deals:restore` + scope | Planned |

**PATCH `/deals/:id/stage` request**
```json
{ "stageId": "uuid", "note": "Proposal sent" }
```

### 10.8 Pipelines
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/pipelines` | List pipelines and stages | `pipelines:read` | Planned |
| POST | `/pipelines` | Create pipeline | Admin/Manager | Planned |
| PATCH | `/pipelines/:id` | Update pipeline | Admin/Manager | Planned |
| POST | `/pipelines/:id/stages` | Add stage | Admin/Manager | Planned |
| PATCH | `/pipelines/:id/stages/:stageId` | Update/reorder stage | Admin/Manager | Planned |

### 10.9 Tasks
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/tasks` | List tasks | `tasks:read` | Planned |
| POST | `/tasks` | Create task | `tasks:create` | Planned |
| GET | `/tasks/:id` | Get task detail | `tasks:read` + scope | Planned |
| PATCH | `/tasks/:id` | Update task | `tasks:update` + scope | Planned |
| PATCH | `/tasks/:id/complete` | Mark complete | `tasks:update` + scope | Planned |
| PATCH | `/tasks/:id/cancel` | Cancel task | `tasks:update` + scope | Planned |

### 10.10 Activities
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/activities` | List activities (filter by related record) | `activities:read` | Planned |
| POST | `/activities` | Create activity/note | `activities:create` | Planned |
| GET | `/activities/:id` | Get activity detail | `activities:read` + scope | Planned |

### 10.11 Dashboard
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/dashboard/summary` | Dashboard metrics for date range | `dashboard:read` | Planned |
| GET | `/dashboard/pipeline` | Pipeline summary | `dashboard:read` | Planned |
| GET | `/dashboard/tasks` | Task summary | `dashboard:read` | Planned |

**Query params:** `from`, `to`, `ownerId` (admin/manager only as permitted).

### 10.12 Reports
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/reports/sales` | Sales performance report | `reports:read` | Planned (Phase 2+) |
| GET | `/reports/conversion` | Conversion report | `reports:read` | Planned (Phase 2+) |

### 10.13 Notifications
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| GET | `/notifications` | List current user's notifications | Authenticated | Planned |
| PATCH | `/notifications/:id/read` | Mark notification read | Owner only | Planned |
| POST | `/notifications/read-all` | Mark all read | Owner only | Planned |

### 10.14 AI (Phase 3)
| Method | Path | Description | Permission | Status |
|---|---|---|---|---|
| POST | `/ai/leads/:id/summary` | Generate lead summary | `ai:use` + lead scope | Planned |
| POST | `/ai/leads/:id/email-draft` | Generate sales email draft | `ai:use` + lead scope | Planned |
| POST | `/ai/assistant/query` | Ask question over permitted CRM data | `ai:use` | Planned |

**AI response example**
```json
{
  "success": true,
  "data": {
    "type": "lead_summary",
    "label": "AI-generated",
    "content": "...",
    "sources": ["lead", "activities"],
    "generatedAt": "2026-05-13T10:00:00Z"
  }
}
```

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
