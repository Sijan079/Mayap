import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { driveName, eventDetails, isDriveLink, pickedFile, markChange, mayTakeAttendance, newEvent, newVisitor, nameKey, rate, todayIn, weeklyDates } from "./event-rules.ts";

export function runEventRulesTests() {
  const id = "3f2b8c1e-1111-4222-8333-944455556666";
  // Sunday morning in Manila is still Saturday in UTC.
  assert.equal(todayIn(new Date("2026-12-26T20:00:00Z")), "2026-12-27");
  assert.deepEqual(weeklyDates("2026-12-27", 3), ["2026-12-27", "2027-01-03", "2027-01-10"]);
  assert.ok(mayTakeAttendance({ role: "ADMIN", userId: "a" }, "b"));
  assert.ok(mayTakeAttendance({ role: "MEMBER", userId: "b" }, "b"));
  assert.ok(!mayTakeAttendance({ role: "MEMBER", userId: "a" }, "b"));
  assert.equal(rate([true, false, undefined, true]), 67);
  assert.equal(rate([undefined]), null);
  assert.equal(nameKey("Jun", "Dela  Cruz"), nameKey("jun dela", "Cruz"));
  assert.ok(newEvent.safeParse({ typeId: id, date: "2026-12-27", checkerUserId: "u" }).success);
  assert.ok(!newEvent.safeParse({ typeId: id, date: "2026-02-30", checkerUserId: "u" }).success);
  // The form sends its own id, so sending it twice adds one event.
  assert.equal(newEvent.safeParse({ id, typeId: id, date: "2026-12-27", checkerUserId: "u" }).data?.id, id);
  assert.equal(newVisitor.safeParse({ id, firstName: "Ana" }).data?.id, id);
  assert.ok(!newEvent.safeParse({ id: "1", typeId: id, date: "2026-12-27", checkerUserId: "u" }).success);
  assert.ok(markChange.safeParse({ personId: id, present: null }).success);
  assert.ok(!markChange.safeParse({ personId: id }).success);

  // Files are links to Google Drive and nothing else, since the page turns them into real links.
  const doc = "https://docs.google.com/document/d/abc/edit?usp=sharing";
  assert.ok(isDriveLink(doc) && isDriveLink("https://drive.google.com/file/d/abc/view"));
  for (const bad of ["javascript:alert(1)//docs.google.com", "http://docs.google.com/document/d/abc", "https://docs.google.com.evil.com/x", "https://evil.com/?u=docs.google.com", "https://docs.google.com@evil.com/x", "https://me@docs.google.com/x", "docs.google.com/x", ""]) assert.ok(!isDriveLink(bad), bad);
  assert.equal(driveName(doc), "Google Doc");
  assert.equal(driveName("https://docs.google.com/spreadsheets/d/abc"), "Google Sheet");
  assert.equal(driveName("https://drive.google.com/drive/folders/abc"), "Drive folder");
  assert.deepEqual(eventDetails.parse({ title: "  Christmas   fellowship ", details: " One\n\nTwo ", files: [{ name: " Plan ", url: ` ${doc} ` }] }), { title: "Christmas fellowship", details: "One\n\nTwo", files: [{ name: "Plan", url: doc }] });
  assert.ok(eventDetails.safeParse({ title: "", details: "", files: [] }).success);
  assert.ok(!eventDetails.safeParse({ title: "", details: "", files: [{ name: "Plan", url: "https://evil.com" }] }).success);
  assert.ok(!eventDetails.safeParse({ title: "", details: "", files: Array(21).fill({ name: "Plan", url: doc }) }).success);

  // What Google's file picker hands back is checked like a pasted link.
  assert.deepEqual(pickedFile({ name: " Plan  2026 ", url: doc }), { name: "Plan 2026", url: doc });
  assert.equal(pickedFile({ name: "", url: doc })?.name, "Google Doc");
  assert.equal(pickedFile({ name: "x".repeat(300), url: doc })?.name.length, 120);
  assert.equal(pickedFile({ name: "Plan", url: "https://evil.com" }), null);
  assert.equal(pickedFile({ name: "Plan" }), null);

  // Every route goes through the shared read or write guard.
  const api = (path: string) => readFileSync(new URL(`../../../app/api/mayap/events/${path}`, import.meta.url), "utf8");
  for (const path of ["route.ts", "[id]/route.ts", "[id]/cancel/route.ts", "[id]/marks/route.ts", "[id]/done/route.ts", "[id]/details/route.ts", "[id]/visitors/route.ts", "types/route.ts", "types/[id]/route.ts", "report/route.ts"]) {
    assert.match(api(path), /(readRoute|writeRoute)[(<]/, path);
  }
  const guard = readFileSync(new URL("./event-routes.ts", import.meta.url), "utf8");
  assert.match(guard, /requireSameOrigin\(request\);\s+const context = await requireWorkspaceContext\(workspaceSlugFromRequest\(request\)\)/);
  assert.match(readFileSync(new URL("./event-queries.ts", import.meta.url), "utf8"), /mayTakeAttendance\(context, event\.checkerUserId\)/);
  // Details are for the same people as attendance: Owners, Admins and this event's checker.
  assert.match(readFileSync(new URL("./event-queries.ts", import.meta.url), "utf8"), /saveDetails\([^)]*\)[^{]*\{\s+const event = await takable\(context, id\);\s+if \(!event\) return notFound;/);
}
