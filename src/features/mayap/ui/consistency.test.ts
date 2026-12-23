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
];

export function runMayapConsistencyTests() {
  assert.ok(screens.length > 10, "the Mayap screens were found");
  const found = screens.flatMap((file) => {
    const source = readFileSync(file, "utf8");
    return RULES.filter(({ pattern, allow }) => pattern.test(source) && !allow?.includes(file)).map(({ rule }) => `${file}: ${rule}`);
  });
  assert.deepEqual(found, [], "every screen uses the shared pieces");

  // The older global rule resets the font of every control, which cancels Tailwind's font classes.
  const css = readFileSync("src/app/globals.css", "utf8").replaceAll("\r", "");
  const reset = /([^{}]+)\{\s*font: inherit;\s*\}/.exec(css)?.[1] ?? "";
  for (const control of ["button", "input", "select", "textarea"]) assert.match(reset, new RegExp(`${control}:not\\(:where\\(\\.mayap \\*\\)\\)`), `${control} text keeps its Mayap weight`);
}
