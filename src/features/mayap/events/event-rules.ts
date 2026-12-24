// Pure rules for events and attendance, shared by the server and the screens.
import { z } from "zod";

export const CHURCH_TIMEZONE = "Asia/Manila";
export const DEFAULT_EVENT_TYPES = ["Sunday School", "Prayer Time", "Fellowship"];
// A weekly event is made this far ahead, so nothing has to run later.
export const WEEKLY_DATES = 26;
export const UPCOMING_DAYS = 35;

// Today where the church is, not where the server is.
export const todayIn = (now: Date, timeZone = CHURCH_TIMEZONE) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

export const addDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
export const weeklyDates = (first: string, count: number) => Array.from({ length: count }, (_, index) => addDays(first, index * 7));

export const isManager = (role: string) => role === "OWNER" || role === "ADMIN";
export const mayTakeAttendance = (context: { role: string; userId: string }, checkerUserId: string) => isManager(context.role) || context.userId === checkerUserId;

// Share of finished dates with a row for this person on which they were present.
export const rate = (marks: (boolean | undefined)[]): number | null => {
  const counted = marks.filter((mark) => mark !== undefined);
  return counted.length === 0 ? null : Math.round((counted.filter(Boolean).length / counted.length) * 100);
};

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.")
  .refine((value) => !Number.isNaN(Date.parse(value)) && addDays(value, 0) === value && value >= "2000-01-01" && value <= "2100-01-01", "Enter a real date.");
const id = z.uuid("Choose one from the list.");
const userId = z.string().min(1).max(64);
const scope = z.enum(["this", "later"]).default("this");
const clean = (value: string) => value.trim().replace(/\s+/g, " ");
const typeName = z.string().transform(clean).pipe(z.string().min(1, "Give the type a name.").max(40, "That name is too long."));

export const newEvent = z.object({ id: id.optional(), typeId: id, date, checkerUserId: userId, weekly: z.boolean().default(false) });
// Reassign sends the checker alone, so later dates keep their own type and date.
export const eventChange = z.object({ typeId: id.optional(), date: date.optional(), checkerUserId: userId, scope });
export const eventCancel = z.object({ scope });
export const markChange = z.union([z.object({ all: z.literal(true), personIds: z.array(id).min(1).max(5000) }), z.object({ personId: id, present: z.boolean().nullable() })]);
export const newType = z.object({ name: typeName });
export const typeChange = z.object({ name: typeName.optional(), active: z.boolean().optional() }).refine((value) => value.name !== undefined || value.active !== undefined, "Change something first.");
export const newVisitor = z.object({
  id: id.optional(),
  firstName: z.string().transform(clean).pipe(z.string().min(1, "Enter a first name.").max(80, "That name is too long.")),
  lastName: z.string().transform(clean).pipe(z.string().max(80, "That name is too long.")).default(""),
  teamId: id.nullable().default(null),
});

// The browser opens these links, so only Google's own addresses over https are let in.
export const isDriveLink = (value: string) => {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  return url.protocol === "https:" && ["drive.google.com", "docs.google.com"].includes(url.host) && !url.username && !url.password;
};
// The app cannot read a file's real name from its link, so it offers the kind of file.
export const driveName = (value: string) => {
  const path = isDriveLink(value) ? new URL(value).pathname : "";
  if (path.startsWith("/document/")) return "Google Doc";
  if (path.startsWith("/spreadsheets/")) return "Google Sheet";
  if (path.startsWith("/presentation/")) return "Google Slides";
  if (path.startsWith("/forms/")) return "Google Form";
  return path.includes("/folders/") ? "Drive folder" : "Drive file";
};
export const MAX_FILES = 20;
export const eventFile = z.object({
  name: z.string().transform(clean).pipe(z.string().min(1, "Give the file a name.").max(120, "That file name is too long.")),
  url: z.string().trim().max(2000, "That link is too long.").refine(isDriveLink, "Paste a Google Drive link."),
});
// One file as Google's picker describes it, or null when it has no link we accept.
export const pickedFile = (picked: { name?: string; url?: string }) => {
  if (!picked.url || !isDriveLink(picked.url)) return null;
  return { name: clean(picked.name ?? "").slice(0, 120).trim() || driveName(picked.url), url: picked.url };
};
export const eventFiles = z.array(eventFile).max(MAX_FILES, `An event can have ${MAX_FILES} files.`);
export const eventDetails = z.object({
  title: z.string().transform(clean).pipe(z.string().max(120, "That title is too long.")),
  details: z.string().trim().max(10_000, "Those details are too long."),
  files: eventFiles,
});

// The same person typed with other spacing or capitals, or split differently between first and last name.
export const nameKey = (firstName: string, lastName: string) => clean(`${firstName} ${lastName}`).toLowerCase();
