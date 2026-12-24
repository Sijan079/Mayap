# Access and Privacy

Baseline: 2026-12-24. Later changes are recorded in `docs/changes/YYYYMMDD.md`.

## Who has an account

Group leaders and attendance checkers. The people on the list do not log in. Anyone can sign in, but signing in alone
opens nothing: a person needs an approved workspace or an invite.

## Roles

| | Owner | Admin | Member | Checker of an event |
| --- | --- | --- | --- | --- |
| See People and Teams | Yes | Yes | Only if granted | No |
| Add or edit people and teams | Yes | Yes | Only if granted | No |
| Import and export People | Yes | Yes | No | No |
| Add, rename or archive fields | Yes | Yes | No | No |
| See values of Admins only fields | Yes | Yes | No | No |
| Add, edit, reassign or delete events | Yes | Yes | No | No |
| Open an event: attendance and details | Yes | Yes | No | That event only |
| See the attendance report | Yes | Yes | No | No |
| Invite Members, see emails | Yes | Yes | No | No |
| Invite or remove an Admin | Yes | No | No | No |

- A Checker is a workspace member with a login, chosen per event. They get names, teams and marks, and nothing else
  from People. A visitor they add becomes a Person.
- Attendance can be taken on the day of the event or later, never before.
- A Member with no access to People opens on Events and sees only the events they check.
- Every member can see who is in the workspace. Members see no emails but their own.
- People grants are VIEW, CREATE and EDIT (edit includes archive and restore); the last two also need VIEW. Teams
  follow People. There is no screen for granting them to a Member yet.
- **Deleting a person for good is for Owners and Admins only.** An older route still does it, and no Mayap button
  uses it.

### Platform admin

A flag on the user (`isPlatformAdmin`), set by hand. It opens `/admin`: approve or reject requests, turn a workspace
off or on, delete one that is off (its name must be typed). It does not open a workspace's people; for that they
must be a member.

## Rules for every route

- Check the signed-in user, then active membership, role and grant, inside the handler. The proxy does not
  authorize, and hiding a button or an address is not access control.
- A route that changes something also checks that the request came from our own site (`requireSameOrigin`). Mayap, admin
  and invite routes do. **Not yet:** asking for a workspace, changing a member or their grants, and the older routes
  (`people`, `ministries`, `settings`, `pap`, `feedback`, `error-notifications`, captions). See Known problems in
  `Roadmap.md`.
- Name the workspace in every read and write.
- Remove what the person may not see on the server, not on the screen.
- Say "not found" for something in another workspace.
- Nothing without a login reads People, Teams, Events or Attendance.

## Invites

- Tied to one email, used once, and good for 30 days. The access it gives does not run out.
- Joining never changes a role someone already has, and never lets a suspended person back in.
- A link opened with the wrong email, or an old one, does not name the workspace.
- One person can send 50 a day.

## Private details

Birthdays, baptism, contact details, notes and attendance say something about someone's religion, and many of the
people are minors. In the Philippines the Data Privacy Act likely treats religious affiliation as sensitive. This is
an unchecked reading, not legal advice; **get qualified advice before another church joins.**

- Phone, email and notes are read for one person at a time and never sent with a list.
- In an export, only name, status and teams start ticked.
- The app records who added or changed a person. It does not record who looked.
- Search text is never put in the address, because names do not belong there.
- Nothing is cached on the phone.
- Workspaces never see each other's people.
- Never copy real names or details into docs, tests, sample data, design files or logs.

## Google Drive

Google decides who can open a file. The app sees only the files a person picks, stores a name and a link, and never
saves the Google token. A link in an event is not a permission to open the file.

## Secrets

- Provider keys, mail passwords, OAuth secrets and database dumps are never committed.
- Secrets never use a `NEXT_PUBLIC_` name. The browser gets only the Supabase address and publishable key, and on an
  event page the two picker settings, so the picker key must be limited to our sites in Google Cloud.

## Hidden: Sermon Captions

Keeps its own VIEW, OPERATE and SHARE permissions. Its viewer returns caption text only, and only an Owner or Admin can
replace the link. All of it answers 404 while hidden.
