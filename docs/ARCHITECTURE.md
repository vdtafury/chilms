# CHILMS — Architecture & Product Decisions

> **CHILMS** is the Learning Management System of **CHI Institute**
> (Cairo Higher Institute for Engineering, Computer Science & Management).
> The platform is built for this single institute only — it will never serve
> another institution. There is no multi-tenancy, no tenant picker, no
> self-registration: users sign in with email + password, and every row in
> the database belongs to CHI directly.

---

## 1. Model (المعهد ≠ الهيكل الأكاديمي)

Two concepts are deliberately separated:

| Concept | Meaning | Examples |
|---|---|---|
| **Institute** (`institute`, singleton row id=1) | CHI itself: profile (name, contact, address) and theme tokens (`theme_json`) | Cairo Higher Institute… — the only institute this platform will ever serve |
| **Academic Structure** (`academic_units`) | The institute's *internal* hierarchy — a generic tree (faculty, department, program, semester, batch…) whose node kinds the institute can shape freely | Faculty → Department → Program → Semester |

There are no tenant columns anywhere: no `institutions` table, no
`institutionId` on any row, no cross-tenant identity. The institute profile
and theme are read/written through `GET|PATCH /api/institute` (edits are
restricted to the institute admin and academic manager).

## 2. Roles (الأدوار)

Core role set (6):

`INSTITUTION_ADMIN`, `ACADEMIC_MANAGER`, `TEACHER`, `TEACHING_ASSISTANT`, `STUDENT`, `PARENT`

Permission sketch:

- **Institution Admin** — full control: users (incl. admins), institute profile & theme settings, structure, courses, books, reports.
- **Academic Manager** — structure, users (non-admin), courses, books, reports; theme preview.
- **Teacher** — own courses, assignments, grading, library content.
- **Teaching Assistant** — grading & course follow-up for assigned courses.
- **Student** — enrolled courses, submissions, grades, reading/highlights.
- **Parent** — read-only view of linked students (grades, pending assignments).

Sign-in is email + password only (`POST /api/auth/login`); the JWT carries
`{ sub, role, email }` and every endpoint authorizes from the caller's role.

## 3. Core modules

Users & Roles · Academic Structure · Courses & Enrollments · Books &
Resources (+ interactive reader & highlights) · Assignments · Submissions ·
Grading · Notifications · Reports & Analytics.

## 4. Theming (ثيم معهد CHI — الافتراضي)

Institute theme tokens are stored in the singleton `institute.theme_json`
and applied as CSS variables from the Settings page, so the platform can
re-brand CHI without code changes. Defaults seeded for CHI:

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
  (free tier is enough for the institute); locally either the embedded PGlite
  server (`npm run db:local` in `apps/api`, data in `apps/api/data/pglite`)
  or `docker-compose.yml`. Migrations run automatically on boot, followed
  by a one-time demo seed when the database is empty.

Monorepo: `apps/api`, `apps/web` (npm workspaces).

## 6. Roadmap

1. **Delivered** — single-institute core for CHI: roles, structure, courses, library + interactive reader, assignments/submissions/grading, notifications, reports, theming/settings.
2. **Next** — real file uploads (books/assignment attachments on object storage), exams/quizzes, attendance.
3. **Later** — audit log, mobile app API hardening.
