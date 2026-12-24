# Design

Status: contract for Mayap, rewritten 2026-12-24 after four questions to the owner (see
`docs/changes/20261224.md`). It replaces the WorshipFlow look (indigo and teal, dark side menu, Inter), which
stays in git history. The hidden Sermon Captions screens still use that older look; the reasoning behind them
is in `docs/design/decisions.md`. Restyle them with this file if Captions comes back.

Sources of truth, in order: this file, the values in `src/styles/mayap.css`, the shared pieces in
`src/features/mayap/ui/`. The owner's "Mayap" design system page in Claude shows the same rules with
previews; where it differs, this file wins.

Each rule is **Built** unless it says **Target** (decided, not in the code yet).

## Who it is for

Group leaders and attendance checkers. Most are under 30, on a phone, often with one hand. Older people use it
too, so plain words, large tap areas and strong contrast are rules, not extras.

## Principles

1. **One job per screen, one main button.** The next action is easy to find and there is only one of it.
2. **Less text.** A screen holds data, labels, actions and states. No subtitles, taglines, tips or helper
   paragraphs. Explain only when an action is risky or cannot be undone.
3. **The same job looks the same everywhere.** Screens use the shared pieces; they never draw their own dialog,
   tabs, error, title or row menu.
4. **Nothing is lost by accident.** People, teams, fields and events are archived or hidden, not erased. Unsaved
   typing asks before it goes.
5. **Every press answers.** A pressed button shows it is working, cannot be pressed twice, and ends with a clear
   success or a clear error.
6. **No blank space for its own sake.** Fields and panels share the width they have.

## Words

- Plain English, one to three words on a button: "Add person", "Send invite".
- No exclamation marks, no emoji, no marketing words. Sentence case everywhere, page and dialog titles included.
- An empty list says so in a few words ("No teams."), with one action if there is a next step.
- An error says what failed and what to do next, in one line. `request()` in `ui/request.ts` writes these.
- Use the words people use: People, Teams, Events, Attendance, Checker. Say Teams, never Ministries.
- Sample data is invented. Never put a real person's name or details in the design files, docs or tests.

## Colour: ink and marigold

Use the `my-` classes (`bg-my-brand`, `text-my-ink-muted`). Never write a raw colour in a component.

| Name | Light | Dark | For |
| --- | --- | --- | --- |
| ground | `#fbf7ee` | `#141311` | Page background |
| card | `#ffffff` | `#1f1d1a` | Cards, dialogs, fields |
| sand | `#f1ece0` | `#2a2723` | Table headers, hover, disabled fills |
| ink / ink-mid / ink-muted | `#1c1915` / `#4d463d` / `#5c554b` | `#f2ede4` / `#cdc6b8` / `#b5ad9f` | Text, strongest to quietest |
| line / field-border | `#e7e1d6` / `#7c7365` | `#37332e` / `#8a8174` | Hairlines / edges of fields and buttons |
| brand (hover) | `#23409a` (`#1b3380`) | `#8fa8f5` (`#a9bdf8`) | Main button, links, chosen tab, focus |
| brand-tint | `#e8edfb` | `#222a45` | Chosen rows, avatars, the Upcoming tag |
| marigold | `#f2b134` | `#f2b134` | Warm fills only, always with dark ink on top |
| danger / danger-wash | `#b42318` / `#fdecea` | `#f2958b` / `#3b1c19` | Errors, Delete, Sign out, the Not done tag |
| success, warning | in `mayap.css` | in `mayap.css` | A good or careful state, always with a word |

- Dark mode follows the device. There is no colour picker and no second theme.
- Blue is for actions and the chosen thing. Red is for errors and for what removes or undoes. Marigold is never text.
- Colour never carries meaning alone: a tag always has its word.
- The logo's marigold dot never changes. Its bowl is blue on light and cream on dark.

## Type

- **Gabarito** for the name, page titles and dialog titles. **Atkinson Hyperlegible Next** for everything else.
- Sizes: page title 28px, dialog or section title 22px, body, fields and buttons 16px, captions and table headers
  14px, tags 12px. No other sizes, and nothing under 12px. The landing page has its own larger sizes.
- A page title never splits a word. A list page's title stays on one line; the title of a person or an event wraps
  between words.

## Shape and space

- Buttons and fields 10px corners, cards and dialogs 14px, phone sheets 28px on top, tags 6px, avatars round.
- Cards sit flat with a `line` hairline. Only menus, dialogs, sheets and messages have a shadow.
- Never put a card inside a card. Divide a card with hairlines.
- Page content is at most 1080px wide, with 16px side padding on phones and 32px on bigger screens.

## Phone and bigger screens

**640px is the cut-off** (`sm`).

- Below it: a bottom bar with People, Teams, Events and More. More holds the rest of the menu.
- From it: a sidebar on the left that can shrink to icons only.
- **Icons only on phones, icon and name on bigger screens.** An icon-only button always has an accessible name
  and a tooltip. Dialog buttons and the bottom bar keep their names on every size.
- The frequent action sits bottom right on phones, as a round add button. Rare actions sit at the top.
- People who are left-handed get a mirrored layout later (**Target**).

### The title row

The page's buttons stay on the same row as its title. When the space runs out, measured on the page itself and
not the window:

1. The secondary buttons drop to icons first (under 600px).
2. Then the main button (under 440px).
3. On an event, the Attendance and Details tabs become icons, then Done, and only then do they move below.

`HeaderButton` does this. The title always keeps room for its longest word.

## Shared pieces

All in `ui/parts.tsx` and `ui/styles.ts`. `ui/consistency.test.ts` fails when a screen goes around them.

| Piece | Rule |
| --- | --- |
| `HeaderButton`, `FloatingAdd` | Actions on the title row, and the round add button on phones |
| `Tabs` | Pills with counts. They are the filters: teams on People, types on Events. On phones the row slides |
| Search | On its own full-width row, above the tabs |
| `RowMenu` | A ⋮ menu at the end of a row holds every row action. The red one comes last |
| `RestoreButton` | Bringing something back is always one tap and never asks |
| `Dialog` | See below |
| `ConfirmDialog` | For "are you sure?" |
| `SubmitButton`, `BusyIcon` | The main button, with a spinner while it works |
| `Problem` | Every error, with an icon, inside the form or page it belongs to |
| `showSaved()` | A short "Saved" message for five seconds: top on phones, bottom on bigger screens |
| `RowsSkeleton`, `ScreenSkeleton` | Stand-in rows while a list or page loads |
| `Pager`, `BackLink` | Moving through a long list, and back to it |

## Lists

- The whole row opens its item, and the whole row lights up on hover. No arrow at the end.
- On bigger screens a list is a table: header on sand, the first column left-aligned, other columns centred
  under their header, rows about 64px high.
- On phones a row becomes the name, one line of detail and the ⋮ menu.
- Events lead with the date. The type is a coloured tag. **Upcoming** is blue; **Not done** is red.
- A list has three states: stand-in rows while loading, a short empty line, and an error that says what to do.

## Buttons

- 48px high, or 44px in tight rows. Nothing you tap on a phone is under 44px.
- One main (blue) button per screen or dialog. Cancel and side actions are outlined.
- Red is for Delete, Remove and Leave. **Archive is blue**, because nothing is lost.
- A press shows a spinner and ignores more presses until the screen shows the result (`usePending()` in
  `ui/use-pending.ts`). Trying again after a lost connection must not add the same thing twice (`repeatable()`).

## Dialogs

- Buttons sit at the bottom right: Cancel on the left of the pair, the main action furthest right. An extra
  action such as Back sits at the far left.
- 32px padding and 24px between groups on bigger screens. 480px wide, or 640px for long forms.
- On phones the same dialog is a sheet that rises from the bottom.
- Escape, the X and Cancel close it; a tap outside does not. A form with unsaved typing asks "Leave without
  saving?" first (pass `dirty`).
- A question names the thing in its title ("Archive Youth Choir?"), and its button **names the action**: Archive,
  Delete, Remove, Leave. Not "Yes" or "OK".
- Deleting a whole workspace also asks for its name to be typed.

## Forms

- The label sits above the field and is always visible. A placeholder is an example, never the label.
- Fields are 48px high with 16px text, so phones do not zoom in.
- Phones do not open the keyboard by themselves when a dialog opens.

## Account

- **Workspaces and Admin pages:** only the account picture, top right. Its menu holds the name and email, then Admin
  panel (platform admin only) or, on the Admin page, My workspaces, then Sign out in red.
- **Inside a workspace, sidebar:** the account picture and name at the bottom, with the email and Sign out in its menu.
  Switching workspace is the workspace's own row at the top of the sidebar.
- **Inside a workspace, phones:** More holds the name and email, the rest of the menu, Switch workspace and Sign out.

## Motion

- Motion shows a change; it never decorates. Movement is smooth and nothing jumps.
- Loading rows pulse. Everything respects the device's reduced-motion setting.
- The landing page may cross-fade its videos and slides.

## Accessibility

- WCAG 2.2 AA: 4.5:1 for text, 3:1 for the edges of controls, in light and dark. Measure it.
- Focus is a 3px blue ring, 2px away from the control.
- Dialogs keep the keyboard inside and give the focus back when they close.

## Landing page

It has its own approved layout: the blue hero with video loops, the reasons with moving pictures, light and dark,
phone and desktop. It uses these colours and fonts but not the shared app pieces.

## Known gaps

From the last usability rating (73, C, judged on 2026-12-24). These are findings, not decided rules:

- The "Last 2" circles in attendance are never explained.
- There is no undo.
- A greyed-out button does not say why.
- The type filter on Events is lost on refresh.
- Settings, Add field, does not ask before losing typing.

## Checking a new screen

- Does it use only the shared pieces?
- Is there one main button, and does the title row hold at 320px, 375px, 640px and full width?
- Are phone buttons icon only, with names for screen readers?
- Can any grey text be deleted without losing something?
- Does every button show it is working, then say what happened?
- Does it work in dark mode, with the keyboard, and with nothing under 44px on a phone?

## Automated checks

`npm test` runs `ui/consistency.test.ts` (shared pieces, sizes, busy buttons, unsaved typing) and
`src/lib/design-rules.ts` (no text under 12px, no raw hex colours in `.tsx`). Older violations are listed in
`src/lib/design-rules-baseline.json`; never regenerate it to let a new one in.

`tokens.css` and `src/app/globals.css` belong to the older look and still carry the hidden Captions screens. New
work uses `src/styles/mayap.css`.
