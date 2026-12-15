# Kontrora (full-stack-assignment) → Nexora Integration Notes

**Source inspected:** `F:\full-stack-assignment` (Next.js 16 + React 19 + Supabase + Tailwind/Radix + role/RBAC via Supabase).  
**Target:** Nexora (`F:\Nexora-CRM`, Next.js 14 + React 18 + NestJS + Prisma + Postgres, JWT cookie auth).  
**Rule:** No Kontrora DB/Supabase/auth/infra/runtime dependencies; adapt only patterns/components that fit Nexora’s stack and architecture.

## Verified inventory (high level)

| Area | Kontrora (example paths) | Nexora equivalent/state | Decision |
|---|---|---|---|
| App shell / sidebar | `components/app-layout.tsx`, `components/sidebar/*`, dark theme in `app/globals.css` | Nexora uses simple `aside` per page; light tokens in `apps/web/src/app/globals.css` | **Adapted (partial):** dashboard now uses a clearer sidebar + layout pattern consistent with Nexora tokens (no new deps). Full shared `AppLayout` not adopted (would require larger refactor and different auth model). |
| Dashboard widgets | `app/dashboard/page.tsx`, `components/dashboard/*` | `apps/web/src/app/dashboard/page.tsx` fetches `/dashboard/*` (real API) | **Kept + improved:** Nexora dashboard uses real DB-backed API; UI layout refreshed to be cleaner/readable. Not copying Kontrora widgets (Supabase/data models differ). |
| UI primitives | `components/ui/*` (Radix/shadcn-style), `cn`, many deps | Nexora has minimal Tailwind classes (`card/input/btn-*`) | **Not copied:** dependency and styling system differ (Radix versions, class patterns). Patterns (spacing, hierarchy) referenced only. |
| Auth/RBAC | Supabase auth, `lib/rbac*`, `RoleGuard` | Nest JWT cookie + `JwtAuthGuard`, `RolesGuard`, server-side scoping | **Not copied:** different auth stack; enforce via existing backend guards. |
| Backend/services | Next API routes under `app/api/*` calling Supabase | Nest modules/controllers/services + Prisma | **Not copied:** incompatible runtime/DB. Only behavioral patterns (idempotency idea) already mirrored where relevant (lead qualified → dedupe via `Notification.dedupeKey`). |
| Assets/animations | GIF/logo, motion libs | Nexora uses Lucide/icons; no heavy motion libs | **Skipped** to avoid bundle/dependency churn. |

## What was integrated in this pass (verifiable)

- `apps/web/src/app/dashboard/page.tsx`: updated layout (branded sidebar nav, clearer stat cards, pipeline table styling) aligned to existing Nexora design tokens (`bg-surface`, `card`, `btn-*`). Web `npm run build` passes.
- This file (`INTEGRATION_NOTES.md`) documents the boundary and decisions.

## Intentionally skipped (and why)

- Supabase clients, API routes, SQL/RLS patterns: would violate data/runtime isolation and stack rules.
- Kontrora’s full component library (Radix-heavy): introduces dependency conflicts and large refactor; not required for Phase 1 goals.
- Copying page routes 1:1 (admin flows, onboarding wizards): require different auth/session, permissions model, and backend endpoints not present in Nexora.

## Recommended next integration steps (when time allows)

1. Extract shared web layout (sidebar + header) in Nexora under `apps/web/src/components/layout/*` (pure React/Tailwind), keep auth via existing `/auth/me` fetch pattern.
2. Add reusable UI primitives incrementally (Button/Card/Table wrappers) only if needed, matching current Tailwind tokens.
3. For any “workflow/automation” ideas from Kontrora, re-implement server-side in Nest + Prisma with idempotency and audit fields (no Supabase).
