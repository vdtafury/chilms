# CHILMS — Design Direction (Simple & Professional)

> Product: the digital portal of **Cairo Higher Institute for Engineering,
> Computer Science & Management** (معهد القاهرة العالي — التجمع الأول).
> Primary users: students on phones, faculty, institute administration.

## Identity

**Official, academic, quiet.** The interface should feel like a well-kept
academic register — flat surfaces, hairline rules, tabular numbers, generous
line-height for Arabic text — not like a marketing dashboard template.

Design decisions are justified by three facts about this product:

1. **Task-first, daily use.** Students open the portal to answer: *ما عليّ اليوم؟*
   (assignments due, grades, materials). Every screen leads with that
   information; nothing decorative competes with it.
2. **Institutional trust.** Burgundy is the institute's identity color. It is
   used flat and sparingly (primary actions, navigation, headings accents) —
   never as gradients, glows, or blur decorations.
3. **Color as data, not decoration.** The three division accents
   (Engineering `#eab830`, Computing `#00c451`, Business & IS `#d80089`)
   appear only where they encode meaning: identifying a course/division.
   The amber `#f48e06` is reserved for emphasis that must be seen (focus,
   warnings, the single primary call-to-action) and never carries body text
   on light backgrounds (contrast).

## System rules

| Area | Rule |
|---|---|
| Surfaces | Flat white panels, 1px hairline borders. No resting shadows. Elevation only for modal/popover overlays. |
| Radius | Controls 8px, panels ≤12px. No pill-shaped cards (pills only for true status chips). |
| Color | Solid fills. No gradients on surfaces; no blur blobs/backdrop decoration. |
| Typography | IBM Plex Sans Arabic. Headings bold (700), not black; body ≥14px with relaxed leading for Arabic; numbers tabular and LTR. |
| Icons | Small, muted, functional. No colored icon tiles as decoration. |
| Motion | None decorative. Page loads do not animate; modal/toast transitions ≤150ms. Respect `prefers-reduced-motion`. |
| Layout | Lists/tables for scanning tasks (assignments, grades, users). Cards only for genuinely bounded objects (a book, a course). Metrics are a ruled strip, not a grid of decorated stat cards. |
| Focus | Visible `:focus-visible` outline (burgundy) on every interactive element; Esc closes dialogs; skip-link to content in the app shell. |
| Touch | Controls ≥42px tall; inputs 44px. |
| Text contrast | Secondary text uses ≥70% ink opacity steps that pass WCAG AA on the cream surface; amber text only on dark burgundy. |

## Implementation notes

- The rules are enforced at the **token/component level** (`index.css`
  radius/shadow/animation tokens, `components/ui.tsx` primitives) so every
  page inherits them; page-level one-off styling that violates them
  (gradients, decorative shadows) is removed when touched.
- Theming per tenant still works: institution colors remain CSS variables
  applied at runtime; the flat system uses them as solid fills.
- No fake functionality: every control must do something real. (The
  assignment "attachment name" field is explicitly labeled as a reference
  until real file upload ships — see Phase 1 roadmap.)
- The product is the LMS only — there is **no public institute website**.
  `/` redirects to `/login`, which is a single quiet sign-in card (real
  institute logo from `apps/web/public/logo.png`, institution picker,
  email/password, demo quick-login). Marketing-style presentation pages
  ("about the institute", "contact us") are out of scope.
