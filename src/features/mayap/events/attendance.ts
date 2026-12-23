export type Mark = "present" | "absent";
// A person with no entry is unmarked.
export type Marks = Record<string, Mark>;

export function countMarks(ids: string[], marks: Marks) {
  const present = ids.filter((id) => marks[id] === "present").length;
  const absent = ids.filter((id) => marks[id] === "absent").length;
  return { present, absent, unmarked: ids.length - present - absent };
}

export function markAllPresent(ids: string[], marks: Marks): Marks {
  return { ...marks, ...Object.fromEntries(ids.filter((id) => !marks[id]).map((id) => [id, "present" as const])) };
}

// Who was expected on a date: a visitor only from the day they first came.
export const attendeesOn = <T extends { since?: string }>(people: T[], date: string) => people.filter((person) => !person.since || person.since <= date);

// Share of the dates shown on which the person was present.
export function rate(id: string, dates: { date: string; marks: Marks }[], since = ""): number | null {
  const counted = dates.filter((item) => item.date >= since);
  return counted.length === 0 ? null : Math.round((counted.filter((item) => item.marks[id] === "present").length / counted.length) * 100);
}

export const nextMark = (mark: Mark | undefined): Mark | undefined => (mark === undefined ? "present" : mark === "present" ? "absent" : undefined);

export function weeklyDates(first: string, count: number) {
  return Array.from({ length: count }, (_, index) => new Date(Date.parse(`${first}T00:00:00Z`) + index * 7 * 86_400_000).toISOString().slice(0, 10));
}
