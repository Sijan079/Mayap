# Product

Baseline: 2026-12-24, when the owner accepted the December direction as permanent. It replaces the WorshipFlow
baseline of 2026-10-26, which stays in git history. Later changes are recorded in `docs/changes/YYYYMMDD.md`.

## What Mayap is

Mayap (Kapampangan for "good", Psalm 34:8) is an invite-only web app where a church group keeps its people, teams,
events and attendance in one place. It can be installed on a phone from the browser. It is not in any app store.

It began as WorshipFlow, a worship-service tool and then a plan for a whole church system with a public website.
That was too wide. The need that comes back every week is smaller: who is in our group, what is on, and who came.

## Who it is for

- First: the youth of Angeles City Bible Church, then its other groups.
- Users are group leaders and attendance checkers, mostly under 30 and on phones. Older people use it too.
- The people on the list do not log in. Many are minors, so their details are treated as sensitive.

## What a workspace is

A workspace is **one group inside a church** (youth, choir, a cell group), not a whole church. Everything in it stays
in it. Someone in two groups is entered in each. Nothing built now may assume that a workspace can never have a
parent, because a church may one day own several.

Anyone who signs in can ask for a workspace. The platform admin (the app's owner) approves or rejects it.

## What is in the app

| Part | What it does |
| --- | --- |
| Workspaces | Your workspaces, asking for a new one, joining by invite |
| People | The group's list: add, edit, archive, search, filter by team, import and export |
| Teams | Smaller groups inside the group, each with an optional leader |
| Events | One list of dates with a type and a Checker, single or weekly |
| Attendance | Marking who came to an event, and a report of who has been coming |
| Settings | The group's own person fields, its members and invites |
| Admin | Platform admin only: requests, and turning workspaces off, on, or deleting them |

## How it behaves

### People

- Only a first and last name are required. Built-in details: status, birthday, gender, baptism, phone, email, notes.
- A group can add its own fields (Text, Number, Date, Yes or no). A field belongs to the whole workspace, so every
  person has it, but an empty one is not shown. Its type is fixed once made. It can be limited to Admins.
- People, teams and fields are archived, never deleted, and restoring is one tap.
- Import reads Excel or CSV, shows a preview, flags duplicates, and saves nothing until confirmed. Export lets the
  person choose columns; anything sensitive starts unticked.

### Status

- **Visitor** is a guest. **Regular** has attended for about two months. **Inactive** has not been seen for about two
  months. **Member** is set by hand.
- Today every status is set by hand. The two-month rules are decided but not built (see Roadmap).

### Events

- One list: today and coming dates first, then past ones, newest first. Types are the filters.
- Each group has its own event types. It starts with Sunday School, Prayer Time and Fellowship.
- Weekly makes 26 dates. A change or a delete applies to one date, or to that one and the later ones.
- A past event that was never finished shows **Not done** until someone marks it as done.
- Every event, whatever its type, can hold a title, details and up to 20 Google Drive files, filled in later by
  whoever needs to. A Fellowship's plan and report are files here. There is no separate plan or report record.

### Attendance

- It lives inside an event. A person is Present or Absent; there is no Excused.
- One tap marks someone, and each tap saves. Done counts everyone still unmarked as absent.
- Teams only filter the list. People who came to the last two events are listed first.
- A visitor added on the spot becomes a person with the status Visitor.
- The rate is the finished dates someone attended, out of the finished dates on which they have a mark, so people
  who joined later are not marked down.

### Google Drive

Files stay in Google Drive, which decides who can open them. Mayap keeps the name and the link only.

## Removed

Worship services, songs and the song formatter, media tools, announcements, the older events and the public church
website were removed from the code on 2026-12-22. Their tables and data are kept until a backup is made. They are
not planned to return.

**Sermon Captions is hidden, not removed.** Its code and data stay, and every address of it answers 404.

## Later, not now

Live Google Sheets sync, a church level above workspaces, finances, a left-handed layout.

## Not planned

Chat, push notifications, social features, logins for the people on the list, event sign-up, a page builder,
self-serve billing, a desktop app, an app store release.
