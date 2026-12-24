# Architecture

Baseline: 2026-12-24. Later changes are recorded in `docs/changes/YYYYMMDD.md`. Read
`node_modules/next/dist/docs/` before changing routing, data loading, caching or route handlers; this Next.js
version (16) differs from older ones.

## Stack

Next.js App Router, React, TypeScript, Tailwind CSS, Zod, REST route handlers in `src/app/api/**/route.ts`, Prisma
with PostgreSQL, Supabase Auth, Supabase Storage. TanStack Query, React Hook Form and Radix are used by the hidden
Captions screens and older code; Mayap screens do without them.

No desktop app and no local SQLite. Do not add adapters for them.

## Workspaces

- A workspace is one group inside a church. Everything a group owns carries `workspaceId`, and every read and write
  names it. A `Person` belongs to one workspace; there is no identity across workspaces.
- Workspaces come from a request that the platform admin approves. The person who asked becomes the Owner.
- A turned-off workspace (`deactivatedAt`) cannot be opened by anyone in it (`requireWorkspaceContext`). Only a
  turned-off one can be deleted.
- Nothing may assume a workspace can never have a parent.

## Pages

| Address | What | Who |
| --- | --- | --- |
| `/` | Landing page | Anyone |
| `/login`, `/auth/callback` | Sign in | Anyone |
| `/workspaces` | Your workspaces, requests, joining by invite | Signed in |
| `/admin` | Requests and all workspaces | Platform admin |
| `/w/{slug}/...` | The app: people, teams, events, attendance, settings | Active members |
| `/captions/live/{token}` | Hidden Captions viewer | Answers 404 for now |

App pages live only in `src/app/w/[workspaceSlug]/[[...path]]/page.tsx`, a `switch` on the path. Older bare
addresses (`/dashboard`, `/services`, ...) redirect to `/workspaces`.

There is no public website. The public pages show nothing from any workspace.

## API

- Workspace calls go to `/api/workspaces/{slug}/...`. `src/proxy.ts` rewrites them to the handler and sets
  `x-worship-workspace-slug`, overwriting any value the caller sent.
- **The proxy never authorizes.** It refreshes the session and redirects. Every handler checks active membership,
  role and grant itself.
- Mayap handlers are under `src/app/api/mayap/` (people, fields, teams, events). Admin, request and invite handlers
  are under `src/app/api/admin/`, `workspace-requests/` and `invitations/`.
- Older handlers (`people`, `ministries`, `members`, `settings`, `pap`, `feedback`, `error-notifications`) still
  exist, and few screens use them. They check membership and role, with two gaps listed under Known problems in
  `Roadmap.md`.
- A new id made by a form is accepted only to create, so trying again after a lost connection adds one thing.

## Code layout

- New work goes in small files under `src/features/mayap/<module>/`: `*-rules.ts` or `*-input.ts` for pure rules and
  Zod checks, `*-queries.ts` for the database, `*-screen.tsx` for the page, tests beside them.
- Shared screen pieces are in `src/features/mayap/ui/`. See `DESIGN.md`.
- Prisma is the source of truth for storage.
- Hidden modules are switched in `src/lib/module-gates.ts`.

## Sign-in

- Supabase Auth, with Google or an email link. The project's Google client is set up in Supabase, not in the app.
- `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are read on the server. `next.config.ts` hands exactly these two to
  the browser when it builds, because sign-in runs there. The older `NEXT_PUBLIC_` names still work as a fallback.
- Sign out ends this device's session only.
- When a session that used to work stops working, the proxy logs `auth.session_lost` with Supabase's reason.

## Invites and email

An invite is a link tied to one email address. It is emailed from a Gmail account through `nodemailer`
(`MAIL_USER`, `MAIL_APP_PASSWORD`), and is also shown so it can be sent by hand. Supabase's own invite email is not
used: it does not work with this app's sign-in type (PKCE). In production `APP_URL` builds the link.

## Google Drive

- Bigger screens paste a link. Phones open Google's own file picker, when `GOOGLE_PICKER_CLIENT_ID` and
  `GOOGLE_PICKER_API_KEY` are set.
- The app asks Google for `drive.file` only: the files a person picks. The Google token stays in the open page and is
  never saved. Mayap stores a name and a link.
- The picker settings are read on the server and sent only to a page that may open the event. Google's scripts are
  allowed by the content security policy only when both are set.

## Dates

Event dates are plain days. "Today" is always the day in the Philippines (`Asia/Manila`), wherever the server is.

## Installing on a phone

The app has a web manifest and no service worker. Nothing is cached on the phone, because the app holds details of
minors.

## Hosting

- Vercel runs the app in Seoul (`icn1`), near the database. Pushing `main` releases it to
  `https://sndev-mayap.vercel.app`. Schema changes are applied by hand first; a release does not apply them.
- Preview builds fail for now, because the preview environment has no database setting.
- The database is a hosted Supabase project. Local development uses the same one, so test data is live data.

### Free plan limits

Checked against the docs on 2026-10-26:

- Supabase Free: 500 MB database, 1 GB files, 5 GB traffic, 50 MB per file. A project pauses after a week of low
  activity. Backups on Free are not confirmed; check the dashboard.
- Vercel Hobby: personal, non-commercial use only, and scheduled jobs run at most once a day.
- **Move to paid plans when another church asks to join**, or earlier if anyone is paid for this work.

### Keep-alive

`vercel.json` calls `GET /api/internal/keep-alive` once a day (03:00 to 03:59 UTC). The route needs `CRON_SECRET` (at
least 32 characters), compares it in constant time, and stamps one row so the database does not pause. It also clears
old caption lines. Running it twice is harmless. It does not run under `next dev`.

## Hidden: Sermon Captions

Deepgram and Azure Translator, a private Realtime channel per session, and one stable listener link per workspace.
The details are in the README and `docs/worship/`. Nothing calls these services while Captions is hidden.
