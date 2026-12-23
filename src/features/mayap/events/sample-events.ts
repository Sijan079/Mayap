// Invented sample data for the Events and Attendance screens. Nothing here is read from or saved to the database.
import type { Marks } from "./attendance";

export const TODAY = "2026-12-23";
export const EVENT_TYPES = ["Sunday School", "Prayer Time", "Fellowship"] as const;
export type EventType = (typeof EVENT_TYPES)[number];
export const TEAMS = ["Worship", "Media", "Ushers", "Leaders"] as const;

export type Attendee = { id: string; name: string; team: string; since?: string };
export type ChurchDate = { id: string; type: EventType; date: string; checker: string; marks: Marks };

const names = [
  "Grace Villanueva", "Ben Garcia", "Maria Santos", "Jun Dela Cruz", "Rica Mendoza", "Paolo Reyes", "Joy Lim", "Ana Cruz",
  "Carlo Bautista", "Liza Ramos", "Mark Aquino", "Trina Flores", "Noel Castillo", "Bea Navarro", "Ramon Diaz", "Cely Torres",
  "Jiro Mercado", "Mae Pascual", "Dino Salazar", "Kim Ocampo", "Arvin Lopez", "Sheryl Gomez", "Nico Valdez", "Pia Soriano",
  "Rey Manalo", "Gina Aguilar", "Tomas Rivera", "Ella Domingo", "Vic Santiago", "Lorna Perez", "Enzo Cabrera", "Faith Morales",
  "Gelo Tan", "Hazel Ortega", "Ivan Padilla", "Jessa Marquez", "Kiko Ferrer", "Lani Robles", "Migs Austria", "Nina Galang",
  "Oscar Lacson", "Precy Umali", "Quen Basco", "Rhea Sison", "Sonny Yap", "Tess Abad", "Ulan Vergara", "Wilma Zamora",
];
const teamSizes = [14, 9, 11, 6];
const teamAt = (index: number) => {
  let end = 0;
  for (let team = 0; team < teamSizes.length; team += 1) if (index < (end += teamSizes[team])) return TEAMS[team];
  return "";
};
// The first eight are spread across teams, as in the design.
export const ATTENDEES: Attendee[] = names.map((name, index) => ({ id: `s${index + 1}`, name, team: teamAt((index * 7) % names.length) }));

// A fixed pattern, so the server and the browser draw the same page.
const seeded = (seed: number, share: number): Marks =>
  Object.fromEntries(ATTENDEES.map((person, index) => [person.id, (index * 37 + seed * 11) % 100 < share ? "present" : "absent"]));

const past: [EventType, string, string, number][] = [
  ["Sunday School", "2026-12-20", "Maria Santos", 71], ["Prayer Time", "2026-12-20", "Ben Garcia", 60], ["Fellowship", "2026-12-19", "Maria Santos", 85],
  ["Sunday School", "2026-12-13", "Maria Santos", 75], ["Prayer Time", "2026-12-13", "Ben Garcia", 56], ["Fellowship", "2026-12-12", "Jun Dela Cruz", 81],
  ["Sunday School", "2026-12-06", "Maria Santos", 69], ["Prayer Time", "2026-12-06", "Ben Garcia", 58], ["Fellowship", "2026-12-05", "Jun Dela Cruz", 77],
  ["Sunday School", "2026-11-29", "Maria Santos", 65], ["Prayer Time", "2026-11-29", "Ben Garcia", 54], ["Fellowship", "2026-11-28", "Maria Santos", 79],
];
const upcoming: [EventType, string, string][] = [["Fellowship", "2026-12-26", "Jun Dela Cruz"], ["Sunday School", "2026-12-27", "Maria Santos"], ["Prayer Time", "2026-12-27", "Ben Garcia"]];

export const SAMPLE_DATES: ChurchDate[] = [
  ...past.map(([type, date, checker, share], index) => ({ id: `e${index + 1}`, type, date, checker, marks: seeded(index, share) })),
  ...upcoming.map(([type, date, checker], index) => ({ id: `u${index + 1}`, type, date, checker, marks: {} })),
];
