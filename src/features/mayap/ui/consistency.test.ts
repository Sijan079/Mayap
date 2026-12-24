import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

// The same job looks the same on every Mayap screen: shared pieces live in ui/, screens do not redraw them.
const ROOT = "src/features/mayap";
// The landing page has its own approved layout.
const SKIP = [`${ROOT}/landing/`, `${ROOT}/ui/`];

const screens = readdirSync(ROOT, { recursive: true, encoding: "utf8" })
  .map((name) => `${ROOT}/${name.split(path.sep).join("/")}`)
  .filter((name) => name.endsWith(".tsx") && !SKIP.some((folder) => name.startsWith(folder)));

const RULES: { rule: string; pattern: RegExp; allow?: string[] }[] = [
  // The phone "More" sheet is navigation, not a dialog with fields.
  { rule: "use Dialog from ui/parts", pattern: /role="(alert)?dialog"/, allow: [`${ROOT}/app/app-shell.tsx`] },
  { rule: "use Problem from ui/parts for errors", pattern: /role="alert"/ },
  { rule: "use icon from ui/parts", pattern: /const icon\b|"h-\[18px\] w-\[18px\]"/ },
  { rule: "use title from ui/parts", pattern: /text-\[(28|30)px\]/ },
  { rule: "use Tabs from ui/parts", pattern: /rounded-full px-4 font-semibold \$\{[^}]*\? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid/ },
  { rule: "text is 12, 14, 16, 22 or 28px", pattern: /text-\[(13|15|17|18|19)px\]/ },
  { rule: "say what to do next in errors (use request from ui/request)", pattern: /"Something went wrong|"(Could not|No connection)[^".]*\.?"/ },
];

export function runMayapConsistencyTests() {
  assert.ok(screens.length > 10, "the Mayap screens were found");
  const found = screens.flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return RULES.filter(({ pattern, allow }) => pattern.test(source) && !allow?.includes(file)).map(({ rule }) => `${file}: ${rule}`);
  });
  assert.deepEqual(found, [], "every screen uses the shared pieces");

  // A form that can hold unsaved typing tells its Dialog, which then asks before closing.
  const forms = screens.flatMap((file) => [...readFileSync(file, "utf8").replaceAll("\r", "").matchAll(/<Dialog\b[\s\S]*?\n?\s*<\/Dialog>/g)].map(([dialog]) => ({ file, dialog })));
  const typed = forms.filter(({ dialog }) => /<input(?![^>]*type="(checkbox|radio)")|<textarea/.test(dialog) && !/Type the workspace name/.test(dialog));
  assert.ok(typed.length >= 7, "the forms were found");
  assert.deepEqual(typed.filter(({ dialog }) => !/\bdirty=/.test(dialog)).map(({ file }) => file), [], "forms ask before losing what was typed");

  // Every button that saves shows it is working and cannot be pressed twice. These three send nothing.
  const LOCAL = /label=\{copied|onClick=\{onClose\}|disabled=\{!url\.trim/;
  const unguarded = screens.flatMap((file) => [...readFileSync(file, "utf8").matchAll(/<SubmitButton[\s\S]*?\/>/g)].filter(([button]) => !/\bbusy=/.test(button) && !LOCAL.test(button)).map(([button]) => `${file}: ${button}`));
  assert.deepEqual(unguarded, [], "save buttons pass busy (use ConfirmDialog for a question)");
  assert.match(readFileSync(`${ROOT}/ui/parts.tsx`, "utf8"), /if \(busy \|\| pressed\.current\) return;/, "a dialog sends once per press");
  // After a save the dialog waits for the list, so a list that fails to load must never throw.
  for (const file of ["events-screen", "attendance-screen"]) assert.doesNotMatch(readFileSync(`${ROOT}/events/${file}.tsx`, "utf8").split("const reload")[1].split("useEffect")[0], /await response\.json/, `${file}: read the list with readJson`);
  const signOut = screens.filter((file) => !file.endsWith("/auth/sign-out-button.tsx") && /signOutToLogin/.test(readFileSync(file, "utf8")));
  assert.deepEqual(signOut, [], "use SignOutButton");

  // An event's title never splits a word: the buttons beside it shrink first, by the space the page really has.
  const event = readFileSync(`${ROOT}/events/attendance-screen.tsx`, "utf8");
  assert.doesNotMatch(event, /flex min-w-0 flex-1 flex-wrap[^"]*">\s*<h1/, "the title keeps room for its longest word");
  // globals.css lets headings split anywhere, which also hides their longest word from the layout.
  const splits = screens.filter((file) => /<h1[^>]*[^!]break-words/.test(readFileSync(file, "utf8")));
  assert.deepEqual(splits, [], "titles use !break-words");
  assert.match(event, /sm:@max-\[599px\]:sr-only/, "the tabs drop to icons when the page is narrow");

  // Events is weekly work, so phones show it in the bottom bar.
  assert.match(readFileSync(`${ROOT}/app/app-shell.tsx`, "utf8"), /const PHONE_TABS = 3;/);

  // Every tap target on a phone is at least 44px, so the People checkbox label is w-11.
  assert.match(readFileSync(`${ROOT}/app/people-screen.tsx`, "utf8"), /<label className="[^"]*\bmin-h-16 w-11 shrink-0\b/, "phone checkboxes are 44px wide");

  // The older global rule resets the font of every control, which cancels Tailwind's font classes.
  const css = readFileSync("src/app/globals.css", "utf8").replaceAll("\r", "");
  const reset = /([^{}]+)\{\s*font: inherit;\s*\}/.exec(css)?.[1] ?? "";
  for (const control of ["button", "input", "select", "textarea"]) assert.match(reset, new RegExp(`${control}:not\\(:where\\(\\.mayap \\*\\)\\)`), `${control} text keeps its Mayap weight`);
}
