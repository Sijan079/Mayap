# Roadmap

Baseline: 2026-12-24. The older orders (2026-10-26 and 2026-12-22) are in git history and in `docs/changes/`.
Each step ends with a stated check. Follow the loop: plan, write the failing check first, build, verify, document.

## Built

| Step | What works |
| --- | --- |
| Sign-in | Google or an email link, "Continue as" on the same device, sign out of this device only |
| Workspace approval | Ask for a workspace, approve or reject, turn off, turn on, delete |
| Clean-up | Old modules removed, Captions hidden, all data kept |
| People | Add, edit, archive, restore, notes, the group's own fields |
| Import and export | Excel and CSV, with preview, duplicates and a column choice |
| Teams | Add, edit, archive, restore, add many people at once |
| Events | One list, types, weekly dates, Checker, mark as done |
| Event details | Title, details, Google Drive files, Google's own file picker on phones |
| Attendance | Take it on a phone, add a visitor, a report with rates |
| Invites | An emailed link that lasts 30 days, for people with no account yet |
| One look | Shared pieces on every screen, one press at a time, clear errors, dark mode, phone layout |

The live address is `https://sndev-mayap.vercel.app`. The owner confirmed signing in and the Drive picker there on
2026-12-24.

## Next

The order is not decided. Ask the owner which comes first.

- **Two-month status rules.** Open: which event types count, and whether the app changes the status or only suggests
  it. Cancelled events must not count.
  Check: a visitor with two months of attendance is picked up; a cancelled week changes nothing.
- **Report export.** Attendance to Excel, for Owners and Admins.
  Check: a Checker is refused.
- **Records.** A second view of Events that shows attendance side by side, like the group's old spreadsheet. Designed
  on the canvas under Experimental; not decided. It could replace Attendance in the side menu.
- **Managing members.** Change someone's role, and give a Member access to People, from Settings.
  Check: an Admin cannot make another Admin.
- **Rename a workspace.**
- **Google Sheets.** Import and export on demand.
- **The gaps** listed at the end of `DESIGN.md`.

## Known problems

- An event more than 35 days ahead says Saved but is not in the list until it is closer.
- Preview builds on Vercel always fail, because the preview environment has no database setting. Live builds are fine.
- Older routes that change something do not check that the request came from our own site, unlike Mayap routes. They
  still check sign-in, membership and role. The list is in `Access-and-Privacy.md`. Add the check, or remove the routes
  nothing uses.
- The old screenshot upload routes (`/api/pap/uploads`) still answer for a workspace that is turned off.
- The report of being signed out after about a day has not been seen again, but no one has tested a full day. The
  server logs `auth.session_lost` with the reason if it happens.
- Not tested with a second real account: joining by invite, Copy link, inviting again after an invite runs out.

## Later

- Drop the removed modules' tables, after a backup.
- Decide what happens to Sermon Captions: bring it back in the new look, or remove it.
- Live Google Sheets sync, a church level above workspaces, finances.

## Before another church joins

- Get qualified advice on the privacy law that applies to minors' and religious data.
- Move to paid hosting and database plans (see `Architecture.md`).
- Buy a domain, so invites come from an address of our own.
