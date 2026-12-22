# 2026-12-22: Mayap UI check, install on a phone, sign-out logging

Built with the owner on 2026-12-22 on branch `mayap-ui-check`, as a quick check before the design
session. Inputs: `docs/changes/20261222.md` (workspace is a group, build order) and
`docs/changes/20261222-mayap-attendance.md` (Mayap name, design direction). Core docs are not
changed yet; they wait until the owner accepts these decisions as permanent.

## What was built

- **Trial design.** `src/styles/mayap.css` holds the "Ink and marigold" tokens from the Mayap
  design system, light and dark (dark follows the device). Every name is prefixed `--my-` and
  Tailwind classes are `*-my-*`, so nothing collides with the current tokens. Fonts: Gabarito and
  Atkinson Hyperlegible Next through `next/font`. `DESIGN.md` and `tokens.css` are unchanged
  (Target only); the design session with the owner comes first.
- **Screens.** Landing (`/`), sign-in (`/login`: Continue as, other account, Check your email with
  a 60-second resend, This link has expired), Workspaces (real memberships, role and people
  count), Request a workspace (dialog only; Send request is disabled), and an app frame with a
  collapsible sidebar from 640px and a bottom tab bar below it (People, Teams, More).
- **Sample data only** for People, Teams and Settings (`src/features/mayap/app/sample-data.ts`,
  invented names). Buttons with no data behind them are disabled. No data layer was added.
- **Old modules hidden.** `/w/{slug}` now routes only People, Teams and Settings; `""` and
  `dashboard` go to People. Services, Songs, Media Tools, Events, Announcements, Site and Captions
  code and tables are kept. Source-text tests that pinned the old routes were trimmed and marked
  "old implementation".
- **Continue as.** After sign-in, the device remembers the last account (email, name, picture,
  provider) in `localStorage` (`mayap:last-account`). No tokens are stored. Google accounts
  continue with a `login_hint`; email accounts get a new link. Google counts as the provider whenever it is
  a linked identity, so a person who first used an email link and later added Google still gets the
  one-tap button (fix after the first phone test).
- **Landing videos.** The five hero loops and the Psalm photo from the canvas are in `public/brand/`
  (about 1.5 MB), cross-faded by `hero-video.tsx`, hidden for reduced motion. Not cached offline.
- **Sign in lands on Workspaces.** The list always shows first, even with one workspace; the old auto-jump is gone. On the landing header, Sign in is the primary button and Request a workspace the secondary.
- **Account row (canvas App Screens #7).** The sidebar ends with the avatar and name; Sign out and
  Switch workspace are in its pop-up. On phones the More sheet opens with the account.
- **Sign out is now this device only** (`scope: "local"`). The old Sign out button used the
  default global scope, which ends the session on every device; that may explain some of the
  "signed out after about a day" reports.
- **Installable app.** `src/app/manifest.ts`, icons in `public/icons/` made from the vector mark,
  an Apple touch icon, and theme colours. No service worker, so no page or API response is cached
  on a phone (the app holds data about minors).
- **Proxy.** `/manifest.webmanifest`, `/icon.png`, `/icons/*` and `/brand/*` are public, since phones
  fetch install files without cookies.
- **Sign-out logging.** `src/lib/supabase/session-loss.ts`: when a request carries a Supabase session
  cookie that no longer authenticates, the proxy logs `auth.session_lost` with the Supabase reason.
  No tokens or emails are logged.

## Ruled out for the sign-out bug

- Supabase session limits: Time-box and Inactivity timeout are both 0 (no limit) on the hosted project.
- Proxy cookie hand-off: Next 16 merges refreshed cookies into pages and route handlers
  (`x-middleware-set-cookie`), so the stale-cookie pattern does not apply.
- The old 12-hour `worshipflow_session` cookie in `src/lib/access-auth.ts` is not used.

## Open

- Design session for `DESIGN.md` and `tokens.css` once the owner has tried the trial on a phone.
- Whether to accept the December decisions as permanent, then update `docs/core/`.
- Next.js 16.4.3 reports a known security advisory; upgrade as its own task.
- The People route no longer checks the PEOPLE View grant (the test that enforced it was trimmed).
  Fine with sample data; it must come back before real People data is wired in, since it includes minors.
- Email sign-in inside an installed iPhone app cannot work: the link opens in another browser, which
  lacks the PKCE code verifier. Use Google there, or add a code-entry sign-in later.
- Run a security review of the branch before merging to `main` (auth changes).

## Old modules removed (branch `mayap-project-overhaul`)

**Deleted from the code:** Services, Songs and the song formatter, Media Tools (backgrounds, background removal,
resize, QR, comment cards, extractor), Events, Announcements, and the public site (`/c/{slug}`, page builder,
posts). This covers their routes, features, components, libraries, scripts and tests, the old workspace shell and
the design-system gallery, and the `package.json` scripts that ran them.

**Hidden, not deleted:** Sermon Captions. `src/lib/module-gates.ts` has `CAPTIONS_ENABLED = false`.
The proxy answers 404 for `/captions`, `/api/captions`, `/api/caption-sessions`, `/api/caption-link` and the
workspace-scoped versions. The public listener page and feed skip the proxy, so they refuse themselves.
Turn it back on by setting the flag to `true`.

**Kept:** every database table and all data (dropping them is a later step, after a backup), People,
Ministries, Pap (phone to desktop sharing), error notifications, feedback, the auth routes, the dashboard
route, and `api/settings/{integrations,usage,workspace}`. Also kept: the old People, Ministries and Settings
screens and their libraries, which the new Mayap UI no longer reaches; sweep them when the data layer is built.

**Changed:** the daily keep-alive no longer extends event series. `/c` and `formatter-cleanup` are no longer
public in the proxy. `validation.ts`, `api-client.ts` and `settings-server.ts` were cut down to what is still used.
Tests for deleted code were removed; tests that read deleted files were trimmed.

**Follow-ups:** `module-access.ts` still lists EVENTS, ANNOUNCEMENTS and SITE (stored grants may exist);
`AGENTS.md` scope list and `docs/core/` still describe the removed modules; drop the removed tables later.
