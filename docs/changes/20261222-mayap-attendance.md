# 2026-12-22: Mayap name, design canvas and attendance

Agreed with the owner while designing screens on the Claude design canvas "Mayap - Church Management"
(an artifact in the owner's Claude account). Plan and design only; no code yet. The roadmap order in
`docs/core/Roadmap.md` still applies: attendance stays under "Later" and starts after the Google Sheets step.
`DESIGN.md` is not changed here; the visual decisions below are inputs for a later grilling session.

## Product name and delivery

- Name: **Mayap** (Kapampangan for "good", Psalm 34:8, "Taste and see that the Lord is good"). Replaces WorshipFlow.
- Built first for Angeles City Bible Church (ACBC). Invite-only, multi-church, for church groups (youth, choir, cell groups).
- Audience under 30, warm and welcoming feel.
- Not published to the Play Store. It is a web app installable on the phone (PWA).

## Visual direction (Target, not yet in `DESIGN.md` or `tokens.css`)

- Colours, "Ink and marigold": blue #23409A (hover #1B3380), marigold #F2B134 for fills only with ink #1C1915 on it,
  cream #FBF7EE. Muted #5C554B, mid #4D463D, line #E7E1D6, field border #7C7365, tint #E8EDFB, sand #F1ECE0,
  disabled #8A8174, error #B42318, success #1F6B45.
- Dark mode: ground #141311, card #1F1D1A, ink #F2EDE4, muted ink #B5AD9F, blue lifted to #8FA8F5 for text, borders and
  focus. Blue fills become #4160CC with white or cream text. The logo mark never changes colour in dark mode.
- Fonts: Gabarito (headings, name), Atkinson Hyperlegible Next (body).
- Logo: a marigold circle above a blue bowl, built as vector so it stays legible as an app icon.

## UI rules decided

- Buttons always pair with an icon where the screen is wide enough. Below 640px the app uses a tab bar (two most-used
  tabs, the third is a "More" menu) and icon-only buttons; 640px and up uses the sidebar and icon plus label buttons.
- Sidebar is collapsible to icons only.
- Mobile is designed for one-handed use by right-handed people: frequent actions bottom-right, rare actions at the top,
  destructive actions away from the easy zone, the commit action (Save) on the right. A left-handed mirror is deferred.
- Table cell content is centred under its column header; the Name column stays left-aligned.
- App screens on the canvas show page content only, not the navigation. Navigation lives in Components.
- Team co-leaders are not needed.
- Columns: People columns are defined per workspace, any number can be added, only Name is required. A column is
  archived, never deleted. Type is fixed once created. Age is calculated from Birthday. Sensitive columns can be limited
  to Admins.
- Canvas organisation: screens are grouped by function, one number per function, desktop and mobile together.

## Attendance (new module)

### Model
- **Event** (new, workspace-wide, separate from `ChurchEvent` and `WorshipService`): type (Sunday School, Prayer Time,
  Fellowship, Special), date, repeat (weekly), assigned checker. Events apply to the whole workspace, never to one team.
- **Attendance**: one record per Person per Event with a status of Present or Absent. No Excused status for now.
  Anyone not marked present when the checker saves is absent.
- **Team** (Ministry) is a sub-group of the main group. Teams only filter the roll so it is manageable, with a team
  leader's help. Teams do not own events.
- Visitors can be added on the spot and are marked present.
- The old spreadsheet tracked attendance per name per date, split by semester, with typed notes in cells. The new model
  replaces it with records; the report is built from them and exports to a spreadsheet.

### Roles
- A new **Checker** role, assigned by an Admin or Owner. A Checker takes attendance for any event; group leaders do not
  by default. Roles are then Owner, Admin, Checker, Member. Resolve it with the same grant pattern as other modules
  (Access-and-Privacy.md): a Checker needs attendance mark and view only, not People edit.
- Attendance is sensitive (minors). No public route may read it.

### Take attendance
- Most checkers use phones, so marking is one tap: tapping anywhere on a person's row marks them present; tapping again
  undoes it. Mobile bottom bar (right-hand thumb): count, "Mark all present", Save. "Add visitor" at the top.
- Tabs: All, then one per team. A "Here / Not here" view lists who is still unmarked.
- **Sort order**: people who attended both of the previous 2 events come first, then those who attended 1 of them, then
  everyone else. A "Last 2" dot pair shows why.

### Screens designed (canvas pages "App Screens - Light" and "App Screens - Dark")
- 11. Events: list with Upcoming and Past tabs, type chip, date, checker, "n of 48" bar; Add event dialog; Change role
  dialog with Checker; phone version.
- 12. Take attendance: desktop with segmented Present/Absent, "Last 2", team tabs, Mark all present, Add visitor;
  phone with tap rows, Not here tab, Add visitor sheet.
- 13. Attendance report: names by dates with a Rate column and Export; phone shows dots per date.
- Sample data on the canvas is invented. Do not copy real names from the youth spreadsheet into docs or fixtures; it
  holds minors' names, addresses and phone numbers.

## Open for the build
- Where the Event model's recurrence (weekly) is expanded: stored occurrences or computed on read.
- Whether "Checker" is a role or an action grant on Member (the repo uses grants; the design shows a role).
- Retention and who can export attendance.
