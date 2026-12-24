# Data Model

Baseline: 2026-12-24. Later changes are recorded in `docs/changes/YYYYMMDD.md`. `prisma/schema.prisma` is the source
of truth; this file records what the tables mean and why. Migrations are in `prisma/migrations-current`.

## In use

### Workspace and access

- `Workspace`: name, slug, optional logo, `deactivatedAt` (turned off).
- `WorkspaceRequest`: who asked, workspace name, church name, purpose, and the decision (pending, approved, rejected).
- `WorkspaceMembership`: a user's role (Owner, Admin, Member) and status in one workspace.
- `WorkspaceInvitation`: an email, a role, who sent it, and when it runs out (30 days). Used once.
- `WorkspaceActionGrant`, `WorkspaceRoleActionDefault`: what a Member may do in a module.
- `User`: an account that can sign in. `isPlatformAdmin` is set by hand in the database.

### Person

- `firstName` and `lastName` are both needed. Only a visitor added at an event may have no last name. Shown as "First Last", sorted by last name.
- `status`: VISITOR, REGULAR, MEMBER, INACTIVE, ARCHIVED. See `Product.md` for what they mean.
- Optional: `gender`, `birthdate`, `phone`, `email` (not unique, families share one), `notes`.
- `baptismStatus`, and `baptismDate` only when baptized. Baptized with no date is valid.
- `createdByUserId` and `updatedByUserId` on every change.
- Archiving sets ARCHIVED. Restoring sets REGULAR; the earlier status is not kept.
- There is no link between a Person and a User.

### A group's own fields

- `PersonField`: name, type (TEXT, NUMBER, DATE, YES_NO), `adminOnly`, `archivedAt`. At most 40 live ones per
  workspace. The type never changes. Adding a field needs no migration.
- `PersonFieldValue`: one person's value for one field, stored as text. No row means empty.
- Archiving a field keeps its values, and restoring brings them back.

### Teams

- Stored as `Ministry` and `PersonMinistry` from the older app; the screens always say Teams.
- A person can be in many teams. A team can have one leader, who is also in it. Archived with `active: false`.
- `serviceOnly` teams are left over from worship services and are never shown.

### Events and attendance

- `EventType`: the workspace's own list. Turned off with `active: false`, not deleted.
- `EventDate`: one row per date, with its type and Checker (`checkerUserId`). Dates made by Weekly share a
  `seriesId`. `finishedAt` is Done; `cancelledAt` is what Delete sets, and the marks are kept.
- `title`, `details` and `files` belong to one date even in a weekly series. `files` is a JSON list of
  `{ name, url }`, up to 20, Google Drive addresses only.
- `Attendance`: one row per person and date, `present` true or false. **No row means not marked.** Done writes an
  absent row for everyone still unmarked.
- A rate is worked out when read and never stored.

### Others

- `KeepAlive`: one row that the daily job stamps.
- Caption tables: kept for the hidden module.

## Kept but not used

Worship services and their blocks, templates, songs, tags, checklists, comment cards, generated outputs, automation
jobs, `ChurchEvent` and its dates, posts, the public site's pages and images. Nothing in Mayap reads them. Do not build
on them. Drop them only after a backup, and only when nothing refers to them.

`ChurchEvent` is not `EventDate`: Mayap events are new tables.

## Rules for new tables

- Carry `workspaceId`, and delete with the workspace.
- Turn on row-level security in the same migration. The app reads through Prisma on the server; the browser never
  reads tables directly.
- Add columns and tables before the code that needs them, and remove them after.
- Archive or cancel with a date or a flag. Do not delete what a person typed.
- Do not store what can be worked out, such as age or an attendance rate.
