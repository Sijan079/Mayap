# Mayap

Mayap (Kapampangan for "good", Psalm 34:8) is an invite-only web app where a church group keeps its people, teams,
events and attendance. One workspace is one group. It is live at `https://sndev-mayap.vercel.app` and can be installed on
a phone from the browser.

It began as WorshipFlow, a worship-service tool. Some file, table and repository names still say so.

| Read | For |
| --- | --- |
| [Product](docs/core/Product.md) | What it is, how it behaves, what was removed |
| [Architecture](docs/core/Architecture.md) | Stack, addresses, sign-in, hosting |
| [Data model](docs/core/Data-Model.md) | Tables and what they mean |
| [Access and privacy](docs/core/Access-and-Privacy.md) | Who can do what |
| [Roadmap](docs/core/Roadmap.md) | What is built, what could be next, known problems |
| [DESIGN.md](DESIGN.md) | How screens look and behave |
| [AGENTS.md](AGENTS.md) | Rules for contributors and agents |
| `docs/changes/` | Decisions by date |

## What works today

- Sign in with Google or an email link, ask for a workspace, approve it in the admin panel
- People with the group's own fields, Excel and CSV import and export
- Teams, and adding many people to one at once
- Events, single or weekly, with details and Google Drive files
- Attendance on a phone, and a report of who has been coming
- Invites by email, for people with no account yet

Sermon Captions is hidden: its code and data stay, and its pages answer 404 until `CAPTIONS_ENABLED` in
`src/lib/module-gates.ts` is turned on.

## Local setup

You need Node.js and the hosted Supabase project (or Docker, see below).

```powershell
npm install
Copy-Item .env.example .env
```

Put the hosted Supabase address, publishable key, secret key, pooled `DATABASE_URL` and `DIRECT_DATABASE_URL` in the
ignored `.env.local`. Other settings go in `.env`. Then:

```powershell
npm run dev
```

It opens on `http://localhost:3000`, after checking that sign-in, storage and database point at the same project.

**This is the live database, with real people in it.** What you change locally changes on the live site. For test data,
use Docker (see below). Do not run the seed scripts here.

For sign-in on your computer, open Supabase → **Authentication → URL Configuration**, keep the live address as the Site
URL, and add `http://localhost:3000/**` to **Redirect URLs**. Without it, Supabase sends you to the live site instead.
`supabase/config.toml` only sets up the Docker version.

## Database changes

`npm run dev` and a release do **not** change the database. Review the new file in `prisma/migrations-current`, then
apply it by hand before the code that needs it goes live:

```powershell
node --env-file-if-exists=.env --env-file=.env.local node_modules/prisma/build/index.js migrate deploy
```

## Commands

```powershell
npm run dev                # Local app with the hosted database
npm run dev:docker         # Local app with a local database
npm test                   # Security, rules and design checks
npm run lint               # ESLint
npm run build              # Prisma generation and production build
npm run test:observability # Failure metrics and log tracing
npm run test:migrations    # Migration order
```

## Settings

Every setting is server-only unless its name starts with `NEXT_PUBLIC_`. `.env.example` lists them all, including some
for removed features that are no longer needed.

| Setting | Needed for |
| --- | --- |
| `DATABASE_URL`, `DIRECT_DATABASE_URL` | The app, and migrations |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Sign-in and storage. The build hands both to the browser. The older `NEXT_PUBLIC_` names still work |
| `SUPABASE_SECRET_KEY`, `SUPABASE_PRIVATE_BUCKET` | Server-side admin and private files |
| `APP_URL` | Sign-in and invite links. Required on the live site |
| `CRON_SECRET` | The daily keep-alive. At least 32 random characters |
| `MAIL_USER`, `MAIL_APP_PASSWORD` | Emailing invites. Without them, send the link by hand |
| `GOOGLE_PICKER_CLIENT_ID`, `GOOGLE_PICKER_API_KEY` | Choosing Drive files on phones. Without them, paste a link |
| `DEEPGRAM_*`, `AZURE_TRANSLATOR_*` | Sermon Captions only |

After changing one, restart `npm run dev`. On Vercel, redeploy.

`APP_ACCESS_USER`, `APP_ACCESS_PASSWORD` and `APP_ACCESS_SESSION_SECRET` belonged to an old shared password. Remove them
wherever they are still set.

### Keep-alive

Vercel calls `/api/internal/keep-alive` once a day (`vercel.json`) and sends `CRON_SECRET`, so the free Supabase project
does not pause. Set the secret in Vercel's Production environment. Without it the route answers 503 and does nothing.

### Google sign-in

Supabase handles it, so the Google secret goes in Supabase and never in this app.

1. In Google Cloud, create a Web OAuth client.
2. Add `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
3. In Supabase → Authentication → Providers → Google, enter the client ID and secret.
4. In Supabase → Authentication → URL Configuration, the Site URL is `https://sndev-mayap.vercel.app`, and Redirect URLs
   include `https://sndev-mayap.vercel.app/auth/callback`.

Downloaded `client_secret*.json` files are ignored by git. If a secret has been exposed, replace it in Google Cloud.

### Invite emails

Use a Gmail account with 2-Step Verification on, make an **App password** in its Google Account, and put the address in
`MAIL_USER` and the app password in `MAIL_APP_PASSWORD`.

### Google Drive file picker

On phones, **Add Google Drive file** (Events, Details) opens Google's file picker.

1. In the Google Cloud project used for sign-in, enable the **Google Picker API** and add the `drive.file` scope under
   **Google Auth Platform → Data Access**.
2. Create an **OAuth client** of type Web application. Under Authorized JavaScript origins add `http://localhost:3000`
   and the live address. No redirect URI or secret is needed.
3. Create an **API key**. Limit it to the Google Picker API and to these websites: `http://localhost:3000/*`, the live
   address with `/*`, and `https://docs.google.com/*`.
4. Put both in `.env` or `.env.local` and in Vercel, then restart or redeploy.

## Workspaces and accounts

- **New workspace:** sign in, choose Request a workspace, and approve it in the admin panel. The person who asked becomes
  the Owner.
- **Platform admin:** set `isPlatformAdmin` to true on the user in the database. There is no screen for it.
- **New member:** Settings → Members → Invite. The link lasts 30 days and works only for that email.

`npm run provision:workspace` is older. It still sends Supabase's own invite email, which does not work with this app's
sign-in, so use a request instead.

## Releasing

Pushing `main` releases to `https://sndev-mayap.vercel.app`. Apply database changes first. Preview builds of other branches
fail for now, because the preview environment has no database setting.

## Installing on a phone

It needs an `https` address, so use the live site.

1. Open it on the phone and sign in.
2. Android (Chrome): menu → Add to Home screen → Install. iPhone (Safari): Share → Add to Home Screen.
3. Open Mayap from the home screen. On iPhone, sign in once more inside it **with Google**: an email link opens in Safari
   or the mail app, not in the installed app, and only works in the browser that asked for it.

## When something goes wrong

- **"Wrong browser for this link":** the email link was opened in another browser than the one that asked for it. Open it
  there, or use Google.
- **"This link no longer works":** it was already used (some mail scanners open links first), or it is too old. How long it
  lasts is set in Supabase under Auth → Email. Ask for a new one.
- **Any other failed sign-in:** look for `auth.sign_in_failed` in the same places as below. It holds the reason.
- **Signed out by itself:** look for `auth.session_lost` in the `npm run dev` window or Vercel's logs. It holds the reason
  Supabase gave. Supabase keeps its own record under Logs → Auth.
- **Google's picker or sign-in is blocked after changing a setting:** restart the app, because the security policy is made
  when it starts.
- **Server errors:** they use structured logs and OpenTelemetry.

## Local database with Docker

Use this when nothing you do should touch the live database.

1. Add the Google sign-in details to the ignored `.env`:

   ```env
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID="your-google-client-id"
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_SECRET="your-google-client-secret"
   ```

2. In the same Google client, add the JavaScript origin `http://localhost:3000` and the redirect URI
   `http://127.0.0.1:54321/auth/v1/callback`.
3. Check that `SUPABASE_URL` in `.env.local.docker` is `http://127.0.0.1:54321`.
4. Start it:

   ```powershell
   npm run dev:docker
   ```

It starts Docker Desktop on Windows when needed, starts the local Supabase, loads `.env.local.docker` over `.env.local`,
applies the migrations and starts the app.

### Copying a workspace to it

Sign in locally first so you have a local account, make a backup of the local database, then run:

```powershell
node scripts/import-remote-workspace.mjs --email owner@example.com --apply --reset-local
```

It replaces the local app tables only, with the workspaces that account belongs to. It skips encrypted integrations and
files. It copies real people's details to your computer, so remove them when you are done.

### Sermon Captions (hidden)

Nothing here works while `CAPTIONS_ENABLED` is false. Kept for when it comes back.

- **Running it:** open `/w/{workspaceSlug}/captions` on the booth PC, choose the input with the options button, then
  **Start captions**. A short drop recovers by itself, and a reload reconnects to the same session. Closing the tab or
  sleep ends it. Follow `docs/worship/captions-booth-checklist.md` first.
- **Listener link:** each workspace has one lasting link, `/captions/live/<token>`, with a QR code. It is built from
  `APP_URL`, which must be the public https address. Regenerate link (Owner and Admin) stops every old one.
- **Limits:** one session per workspace, ending after four hours. The last ten lines stay readable for one hour and are
  erased within a day.
- **Live database:** from `npm run dev`, Start asks for an extra confirmation, because test captions would appear on the
  real link.
- **Permissions:** View, Operate and Share, given to Members by an Admin.
- **Keys:** `DEEPGRAM_API_KEY` (needs Member permission), `AZURE_TRANSLATOR_KEY`, `AZURE_TRANSLATOR_REGION`. For balances,
  `DEEPGRAM_PROJECT_ID` and a separate `DEEPGRAM_BILLING_API_KEY`. None may use a `NEXT_PUBLIC_` name.
- **Where audio goes:** from the booth browser to Deepgram; the text goes through Mayap to Azure. Listeners get English
  text only.
- **Usage:** Settings, Usage shows the month's Azure characters. It never stops a broadcast by itself; the monthly cap is
  `CAPTION_MONTHLY_CHARACTER_CAP`.
