# CHILMS — Architecture & Product Decisions

> **CHILMS** is an **Institution-Agnostic, Multi-Tenant SaaS LMS**.
> One shared core platform serves universities, schools, training centers and
> academies. The first production tenant / pilot use-case is **CHI Institute**
> (higher-education institute — `type = university`), but nothing in the core
> domain is hard-coded to universities.

---

## 1. Tenancy model (المؤسسة ≠ الهيكل الأكاديمي)

Two concepts are deliberately separated:

| Concept | Meaning | Examples |
|---|---|---|
| **Institution** (`institutions`) | The tenant itself: billing owner, branding, status, plan | CHI Institute, a school, a training center |
| **Academic Structure** (`academic_units`) | The tenant's *internal* hierarchy — a generic tree whose node kinds depend on institution type | University: Faculty → Department → Program → Semester. School: Stage → Grade → Class. Center: Track → Batch → Group |

Every tenant-owned row carries `institution_id`. All API queries are scoped to
the caller's tenant (taken from the JWT), so tenants can never read each
 other's data. The **Platform Super Admin** is the only cross-tenant identity;
tenant-scoped endpoints accept an explicit `x-institution-id` header from the
Super Admin to operate inside a tenant.

## 2. Roles (القرارات الأربعة — حُسمت)

| # | Decision | Outcome |
|---|---|---|
| 1 | Per-institution admins? | ✅ **Yes** — Platform Super Admin (whole SaaS) + Institution Admin per tenant |
| 2 | Core role set | `PLATFORM_SUPER_ADMIN`, `INSTITUTION_ADMIN`, `ACADEMIC_MANAGER`, `TEACHER`, `TEACHING_ASSISTANT`, `STUDENT`, `PARENT` |
| 3 | Content ownership | ✅ Each institution manages its own courses, books and assignments independently |
| 4 | Product model | ✅ **SaaS Self-Service**: institutions register themselves (trial) and start immediately; the platform team can also provision institutions from the Super Admin panel |

Permission sketch:

- **Super Admin** — institutions lifecycle, platform stats. No day-to-day teaching.
- **Institution Admin** — everything inside the tenant (users incl. admins, structure, courses, books, settings/theme).
- **Academic Manager** — structure, users (non-admin), courses, books, reports.
- **Teacher** — own courses, assignments, grading, library content.
- **Teaching Assistant** — grading & course follow-up for assigned courses.
- **Student** — enrolled courses, submissions, grades, reading/highlights.
- **Parent** — read-only view of linked students (grades, pending assignments).

## 3. Shared core modules

Users & Roles · Academic Structure · Courses & Enrollments · Books &
Resources (+ interactive reader & highlights) · Assignments · Submissions ·
Grading · Notifications · Reports & Analytics — all tenant-scoped.

## 4. Theming (ثيم معهد CHI — الافتراضي)

Institution theme tokens are stored per-tenant (`institutions.theme_json`)
and applied as CSS variables, so any institution can re-brand without code
changes. Defaults seeded for CHI:

| Token | Value |
|---|---|
| Primary (burgundy) | `#7a1b3d` |
| Primary Dark (gradient/hover) | `#4e0f27` |
| Secondary / accent (amber) | `#f48e06` |
| Surface Light (warm cream) | `#faf6f2` |
| Surface Dark | `#141012` |
| Ink (warm black) | `#1f1a1c` |
| Success (emerald) | `#059669` / `#10b981` |

Department accents: Engineering `#eab830` · Computer Science `#00c451` ·
Business & Information Systems `#d80089` (stored per academic unit / course).

Reader modes: Light `#ffffff` · Sepia paper `#fbf6ec` on `#efe7d8` ·
Dark paper `#1c1619` on `#120e10`. Highlight colors: `#fde047`, `#86efac`,
`#f9a8d4`, `#93c5fd`. These constants live in `apps/web/src/theme.ts`.

## 5. Stack & data path

- **Web:** React + TypeScript + Vite + Tailwind CSS v4 (Arabic RTL UI).
- **API:** Express + TypeScript (REST, JWT auth, Zod validation).
- **DB:** PostgreSQL via Drizzle ORM everywhere. Production uses Supabase
  (free tier is enough for the pilot); locally either the embedded PGlite
  server (`npm run db:local` in `apps/api`, data in `apps/api/data/pglite`)
  or `docker-compose.yml`. Migrations run automatically on boot, followed
  by a one-time demo seed when the database is empty.

Monorepo: `apps/api`, `apps/web` (npm workspaces).

## 6. Roadmap

1. **Phase 0 (this build)** — multi-tenant core, CHI pilot tenant, roles, structure, courses, library + interactive reader, assignments/submissions/grading, notifications, reports, theming, self-service institution registration (trial).
2. **Phase 1** — real file uploads (books/assignment attachments on object storage), exams/quizzes, attendance, payments/plans enforcement.
3. **Phase 2** — per-tenant subdomains, audit log, API keys/webhooks for integrations, mobile app API hardening.
