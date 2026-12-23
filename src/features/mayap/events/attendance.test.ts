import assert from "node:assert/strict";
import { attendeesOn, countMarks, markAllPresent, nextMark, rate, weeklyDates } from "./attendance.ts";

export function runAttendanceTests() {
  assert.deepEqual(countMarks(["a", "b", "c"], { a: "present", b: "absent", gone: "present" }), { present: 1, absent: 1, unmarked: 1 });
  // Mark all fills the gaps and never turns an Absent into a Present.
  assert.deepEqual(markAllPresent(["a", "b", "c"], { b: "absent" }), { a: "present", b: "absent", c: "present" });
  assert.equal(rate("a", [{ date: "1", marks: { a: "present" } }, { date: "2", marks: { a: "absent" } }, { date: "3", marks: {} }, { date: "4", marks: { a: "present" } }]), 50);
  assert.equal(rate("a", []), null);
  assert.equal(nextMark(undefined), "present");
  assert.equal(nextMark("present"), "absent");
  assert.equal(nextMark("absent"), undefined);
  // A visitor is left out of dates before they came.
  const people = [{ id: "a" }, { id: "v", since: "2026-12-20" }];
  assert.deepEqual(attendeesOn(people, "2026-12-13").map((person) => person.id), ["a"]);
  assert.equal(attendeesOn(people, "2026-12-20").length, 2);
  assert.equal(rate("v", [{ date: "2026-12-13", marks: {} }, { date: "2026-12-20", marks: { v: "present" } }], "2026-12-20"), 100);
  assert.deepEqual(weeklyDates("2026-12-27", 3), ["2026-12-27", "2027-01-03", "2027-01-10"]);
}
