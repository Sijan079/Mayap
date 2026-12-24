<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Mayap Agent Guide

Mayap is an invite-only web app where a church group (youth, choir) keeps its
people, teams, events and attendance. One workspace is one group. It began as
WorshipFlow, and some file, table and repository names still say so.

## Source of truth

Read these before planning product, data, or access changes. They are the
baseline; do not work from older memory of the product.

- `docs/core/Product.md`: what Mayap is, how it behaves, what is removed or later
- `docs/core/Architecture.md`: stack, tenancy, routing, sign-in, hosting plans
- `docs/core/Data-Model.md`: tables, what they mean, which are unused
- `docs/core/Access-and-Privacy.md`: roles, route rules, privacy
- `docs/core/Roadmap.md`: what is built, what could be next, known problems
- `DESIGN.md`: the visual contract

When a decision changes a core doc, record it in `docs/changes/YYYYMMDD.md`
with the from and to text, then update the core doc only once the change is
accepted as permanent. If the code and a doc disagree, say so instead of
silently picking one. The code is authoritative for what exists today; the docs
are authoritative for where the product is going.

## Scope guard

In scope: Workspaces (requests, invites, members), People, Teams, Events,
Attendance, Settings, and the platform admin panel.

Hidden: Sermon Captions. Keep its code and data working; do not extend it.

Removed, not planned to return: worship services, songs, media tools,
announcements, the public church website. Their tables are kept until a backup is
made. Do not build on them.

Later: live Google Sheets sync, a church level above workspaces, finances.

Out of scope: chat, notifications, social features, logins for the people on the
list, event sign-up, self-serve billing, a desktop or app store release, generic
role frameworks. If a request falls outside the in-scope list, say so before
implementing it.

## Domain rules

- A workspace is one group. Never assume it can never have a parent.
- `Person` belongs to one workspace. Many are minors: birthday, baptism, contact
  details, notes and attendance are sensitive. Never put real names or details in
  docs, tests, sample data or logs.
- Archive people, teams and fields; cancel events. Hard delete is Owner/Admin only.
- Screens say Teams. The tables behind them are `Ministry` and `PersonMinistry`.
- Mayap events are `EventType` and `EventDate`. `ChurchEvent` is an old, unused table.
- Attendance is Present or Absent, and no row means not marked. Never store a rate.
- Every event type has the same parts. Do not make one type special.
- Google Drive files stay in Drive; store a name and a link only.

## Architecture rules

- Next.js App Router, React, TypeScript, Tailwind, Zod, REST route handlers,
  Prisma with PostgreSQL, Supabase Auth and Storage. Read
  `node_modules/next/dist/docs/` before changing routing, data loading, caching,
  or route handlers.
- App pages live only in `src/app/w/[workspaceSlug]/[[...path]]/page.tsx`.
- Every workspace route handler verifies active membership, role, and the
  per-action grant itself. Proxy only refreshes sessions and redirects. Hiding a
  URL is never access control. A route that changes something also calls
  `requireSameOrigin`.
- Keep Owner/Admin/Member roles. Members resolve personal allow/block settings
  before workspace Member defaults.
- Shared validation lives in Zod modules. Prisma is the source of truth for
  persistence. New work goes in small files under `src/features/mayap/<module>/`;
  split existing large components only when a change touches them.
- A new table carries `workspaceId` and turns on row-level security in its
  migration.
- No Tauri or local-SQLite abstractions.

## Design rules

`DESIGN.md` is the visual contract. Use the shared pieces in
`src/features/mayap/ui/` and the `my-` colours; `ui/consistency.test.ts` fails when
a screen goes around them. The three rules most often missed:

- Icons only on phones, icon and name on bigger screens. Page buttons stay on the
  title row.
- Less text: no subtitles, taglines or helper paragraphs.
- Every button shows it is working, cannot be pressed twice, and says how it ended.

Users are mostly young and on phones, but keep it readable for all: plain wording,
44px tap areas, strong contrast.

Changing `DESIGN.md` goes through a grilling session with the owner first (use the `grilling`
skill): bring the proposed change as numbered questions with a recommended answer each, wait for
the owner's answers, then write it, tag each rule Built or Target, and record the from and to text
in `docs/changes/YYYYMMDD.md`. Do not edit `DESIGN.md` as a side effect of other work. A typo or a
Target that has become Built still gets a one-line check with the owner.

## Working rules

- Start the development server with `npm run dev` for the configured hosted Supabase development project. Use `npm run dev:docker` when isolated local Supabase data is needed. Do not start Next directly unless the user explicitly asks to bypass the configured startup checks.
- The hosted database is also the live one and holds real people. Use `npm run dev:docker` for test data, or ask
  the owner first. Never change or remove entries you did not make.
- Keep REST responses and validation type-safe. Preserve `prisma/` and
  `src/lib/prisma.ts` compatibility.
- `npm test` includes design-rule checks (no text under 12px, no raw hex colors
  in `.tsx`). Existing violations are baselined; new ones fail. See `DESIGN.md`.
- Never commit secrets: provider keys, OAuth client secrets, database dumps.
- Update `README.md` when setup or workflow instructions change. If the
  architecture changes materially, update `docs/core/` through
  `docs/changes/`.

## Change workflow

1. **Plan:** read the relevant source and core docs, state acceptance criteria,
   and name the smallest useful check.
2. **Develop:** write the failing check first for features, fixes, and
   refactors, then the minimum change that passes it.
3. **Verify:** run the narrowest relevant checks, then the project checks for
   the affected area (`npm test`, `npm run lint`, type check). Compare against
   the acceptance criteria and the core docs.
4. **Decide:** if verification fails, return to Develop. Stop only for a real
   external blocker.
5. **Document:** update the matching doc when a contract changes. Report changed
   files, checks run, skipped work, and remaining risks.

Use installed skills when their trigger applies (TDD before behavior changes,
security review for auth, APIs, uploads and private data, code review for
reviews, documentation skills for docs). Read the skill's full `SKILL.md`
before applying it.
