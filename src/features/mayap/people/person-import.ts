// Turns spreadsheet rows into people. Pure: the same rules run for the preview and for the save.
import { z } from "zod";
import { parsePersonInput, type CreatePersonData } from "./person-input.ts";
import { FIELD_TYPES, MAX_FIELDS, parseNewField, planFieldValues, type FieldType } from "./person-fields.ts";
import type { PersonFieldRecord } from "./people-types.ts";

export const MAX_IMPORT_ROWS = 2000;
export const MAX_IMPORT_COLUMNS = 60;

export const IMPORT_TARGETS: [string, string, string[]][] = [
  ["name", "Full name", ["full name", "name", "member name"]],
  ["firstName", "First name", ["first name", "firstname", "given name"]],
  ["lastName", "Last name", ["last name", "lastname", "surname", "family name"]],
  ["phone", "Phone", ["phone", "mobile", "cp no", "cp no.", "cellphone", "contact number", "phone number", "mobile number"]],
  ["email", "Email", ["email", "email address", "e-mail"]],
  ["teams", "Teams", ["teams", "team", "ministry", "ministries"]],
  ["status", "Status", ["status"]],
  ["gender", "Gender", ["gender", "sex"]],
  ["birthdate", "Birthday", ["birthday", "birthdate", "birth date", "date of birth"]],
  ["baptismStatus", "Baptism", ["baptism", "baptized"]],
  ["baptismDate", "Baptism date", ["baptism date", "date of baptism"]],
  ["notes", "Notes", ["notes", "note", "remarks"]],
];

export type ImportColumn = { to: string; name?: string; type?: FieldType };
export type ImportRequest = { headers: string[]; rows: string[][]; columns: ImportColumn[]; dayFirst: boolean; addAnyway: number[] };
// The shape a caller may send; the values themselves are checked row by row.
export const importBody = z.object({
  headers: z.array(z.string().max(200)).min(1).max(MAX_IMPORT_COLUMNS),
  rows: z.array(z.array(z.string().max(5000)).max(200)).max(MAX_IMPORT_ROWS),
  columns: z.array(z.object({ to: z.string().max(64), name: z.string().max(80).optional(), type: z.enum(FIELD_TYPES).optional() })).max(MAX_IMPORT_COLUMNS),
  dayFirst: z.boolean(),
  addAnyway: z.array(z.number().int()).max(MAX_IMPORT_ROWS),
  dryRun: z.boolean(),
});

export type ImportWorkspace = {
  fields: PersonFieldRecord[];
  teams: { id: string; name: string }[];
  existing: { firstName: string; lastName: string; email: string | null }[];
};
export type ImportProblem = { row: number; column: number; label: string; value: string; reason: string };
export type ImportDuplicate = { row: number; name: string; reason: string };
export type ReadyPerson = { row: number; person: CreatePersonData; values: { column: number; value: string }[] };

export function guessColumns(headers: string[], fields: PersonFieldRecord[]) {
  const used = new Set<string>();
  return headers.map((header) => {
    const key = header.trim().toLowerCase().replace(/\s+/g, " ");
    const found = IMPORT_TARGETS.find(([, , aliases]) => aliases.includes(key))?.[0] ?? fields.find((field) => field.name.toLowerCase() === key)?.id ?? "";
    if (!found || used.has(found)) return "";
    used.add(found);
    return found;
  });
}

const PARTICLES = ["dela", "de", "del", "delos", "de los", "van", "von", "san", "santa", "da"];

export function splitName(full: string): [string, string] {
  const clean = full.trim().replace(/\s+/g, " ");
  if (clean.includes(",")) {
    const [last, ...rest] = clean.split(",");
    return [rest.join(",").trim(), last.trim()];
  }
  const words = clean.split(" ");
  if (words.length < 2) return [clean, ""];
  const particle = words.findIndex((word, index) => index > 0 && index < words.length - 1 && PARTICLES.includes(word.toLowerCase()));
  const at = particle > 0 ? particle : words.length - 1;
  return [words.slice(0, at).join(" "), words.slice(at).join(" ")];
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function iso(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date.toISOString().slice(0, 10) : null;
}

// Null means "not a date we can be sure of". Two-digit years are never guessed.
export function parseDate(value: string, dayFirst: boolean): string | null {
  const text = value.trim();
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(text);
  if (match) return iso(+match[1], +match[2], +match[3]);
  match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text);
  if (match) return dayFirst ? iso(+match[3], +match[2], +match[1]) : iso(+match[3], +match[1], +match[2]);
  match = /^([a-z]{3,9})\.? (\d{1,2}),? (\d{4})$/i.exec(text);
  if (match) return MONTHS.includes(match[1].slice(0, 3).toLowerCase()) ? iso(+match[3], MONTHS.indexOf(match[1].slice(0, 3).toLowerCase()) + 1, +match[2]) : null;
  match = /^(\d{1,2})[ -]([a-z]{3,9})\.?[ -](\d{4})$/i.exec(text);
  if (match) return MONTHS.includes(match[2].slice(0, 3).toLowerCase()) ? iso(+match[3], MONTHS.indexOf(match[2].slice(0, 3).toLowerCase()) + 1, +match[1]) : null;
  // Excel stores a date as the number of days since the end of 1899.
  if (/^\d{4,5}(\.\d+)?$/.test(text) && +text > 1 && +text < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(+text) * 86_400_000).toISOString().slice(0, 10);
  return null;
}

const CHOICES: Record<string, Record<string, string>> = {
  status: { visitor: "VISITOR", regular: "REGULAR", member: "MEMBER", inactive: "INACTIVE" },
  gender: { male: "MALE", m: "MALE", female: "FEMALE", f: "FEMALE" },
  baptismStatus: { baptized: "BAPTIZED", yes: "BAPTIZED", "not baptized": "NOT_BAPTIZED", no: "NOT_BAPTIZED", "not sure": "UNKNOWN", unknown: "UNKNOWN" },
};
const YES_NO: Record<string, string> = { yes: "yes", y: "yes", true: "yes", no: "no", n: "no", false: "no" };
const NOT_A_DATE = "Use a date like 1990-03-09.";

const personKey = (first: string, last: string) => `${first} ${last}`.trim().toLowerCase().replace(/\s+/g, " ");
const fail = (error: string) => ({ ok: false as const, error });

export function planImport(request: ImportRequest, workspace: ImportWorkspace) {
  const { headers, rows, columns, dayFirst, addAnyway } = request;
  if (rows.length === 0) return fail("That file has no rows.");
  if (rows.length > MAX_IMPORT_ROWS) return fail(`Import up to ${MAX_IMPORT_ROWS} rows at a time.`);
  if (headers.length > MAX_IMPORT_COLUMNS || columns.length !== headers.length) return fail(`Use up to ${MAX_IMPORT_COLUMNS} columns.`);

  const used = new Set<string>();
  const newFields: { column: number; name: string; nameKey: string; type: FieldType; adminOnly: boolean }[] = [];
  const known = new Map(workspace.fields.map((field) => [field.id, field]));
  const taken = new Set(workspace.fields.map((field) => field.name.toLowerCase()));
  for (const [index, column] of columns.entries()) {
    if (!column.to) continue;
    if (column.to === "new") {
      const parsed = parseNewField({ name: column.name ?? "", type: column.type ?? FIELD_TYPES[0] });
      if (!parsed.ok) return fail(`${headers[index]}: ${parsed.error}`);
      if (taken.has(parsed.data.nameKey)) return fail(`There is already a field called ${parsed.data.name}.`);
      taken.add(parsed.data.nameKey);
      newFields.push({ column: index, ...parsed.data });
      continue;
    }
    const label = IMPORT_TARGETS.find(([key]) => key === column.to)?.[1] ?? known.get(column.to)?.name;
    if (!label) return fail("Choose where each column goes.");
    if (used.has(column.to)) return fail(`Two columns go to ${label}.`);
    used.add(column.to);
  }
  if (!used.has("name") && !(used.has("firstName") && used.has("lastName"))) return fail("Match a Full name column, or First name and Last name.");
  if (used.has("name") && (used.has("firstName") || used.has("lastName"))) return fail("Use Full name, or First and Last name, not both.");
  if (workspace.fields.length + newFields.length > MAX_FIELDS) return fail(`A workspace can have up to ${MAX_FIELDS} fields.`);

  const teamIds = new Map(workspace.teams.map((team) => [team.name.trim().toLowerCase(), team.id]));
  const names = new Set(workspace.existing.map((person) => personKey(person.firstName, person.lastName)));
  const emails = new Set(workspace.existing.flatMap((person) => (person.email ? [person.email.toLowerCase()] : [])));
  const fileNames = new Set<string>();
  const anyway = new Set(addAnyway);
  const problems: ImportProblem[] = [];
  const duplicates: ImportDuplicate[] = [];
  const ready: ReadyPerson[] = [];

  rows.forEach((cells, index) => {
    // The spreadsheet's own row number: the header is row 1.
    const row = index + 2;
    if (columns.every((column, at) => !column.to || !(cells[at] ?? "").trim())) return;
    const input: Record<string, unknown> = {};
    const values: { column: number; value: string }[] = [];
    const found: ImportProblem[] = [];
    const from: Record<string, number> = {};
    const problem = (at: number, reason: string) => found.push({ row, column: at, label: headers[at] ?? "", value: cells[at] ?? "", reason });
    // One value through the same check the form uses, so the error lands on its own cell.
    const check = (key: string, value: unknown, at: number) => {
      const parsed = parsePersonInput({ [key]: value }, "update");
      if (parsed.ok) input[key] = value;
      else problem(at, parsed.error);
    };

    columns.forEach((column, at) => {
      // Our own CSV export adds a ' in front of anything a spreadsheet might run.
      const value = (cells[at] ?? "").trim().replace(/^'(?=[=@+-])/, "");
      const to = column.to;
      if (!to) return;
      from[to] = at;
      if (to === "name") {
        const [first, last] = splitName(value);
        check("firstName", first, at);
        check("lastName", last, at);
        return;
      }
      const field = to === "new" ? { id: "new", type: column.type ?? "TEXT", adminOnly: false } : known.get(to);
      if (field) {
        if (!value) return;
        const tidy = field.type === "YES_NO" ? (YES_NO[value.toLowerCase()] ?? value) : field.type === "NUMBER" ? value.replace(/,/g, "") : field.type === "DATE" ? (parseDate(value, dayFirst) ?? value) : value;
        const planned = planFieldValues([{ id: field.id, type: field.type, adminOnly: false }], { [field.id]: tidy }, true);
        // A cell can tidy away to nothing, such as a lone comma in a number column.
        if (!planned.ok) problem(at, planned.error);
        else if (planned.set[0]) values.push({ column: at, value: planned.set[0].value });
        return;
      }
      if (to === "firstName" || to === "lastName") return check(to, value, at);
      if (!value) return;
      if (to === "teams") {
        const wanted = value.split(/[,;]/).map((part) => part.trim()).filter(Boolean);
        const missing = wanted.find((part) => !teamIds.has(part.toLowerCase()));
        if (missing) return problem(at, `No team called ${missing}.`);
        return check("ministryIds", wanted.map((part) => teamIds.get(part.toLowerCase())), at);
      }
      if (to in CHOICES) {
        const code = CHOICES[to][value.toLowerCase()];
        return code ? check(to, code, at) : problem(at, `Use ${Object.keys(CHOICES[to]).filter((key) => key.length > 1).join(", ")}.`);
      }
      if (to === "birthdate" || to === "baptismDate") {
        const date = parseDate(value, dayFirst);
        return date ? check(to, date, at) : problem(at, NOT_A_DATE);
      }
      check(to, value, at);
    });

    // A baptism date on its own says the person is baptized.
    if (input.baptismDate && input.baptismStatus === undefined) input.baptismStatus = "BAPTIZED";
    if (found.length === 0) {
      const parsed = parsePersonInput(input, "create");
      if (!parsed.ok) problem(from.baptismDate ?? from.name ?? from.firstName ?? 0, parsed.error);
      else {
        const person = parsed.data;
        const name = personKey(person.firstName, person.lastName);
        const reason = names.has(name)
          ? "Already in People"
          : person.email && emails.has(person.email)
            ? "Email already used"
            : fileNames.has(name)
              ? "Twice in this file"
              : "";
        fileNames.add(name);
        if (reason) duplicates.push({ row, name: `${person.firstName} ${person.lastName}`, reason });
        if (!reason || anyway.has(row)) ready.push({ row, person, values });
      }
    }
    // One full name column can fail twice; one line per cell is enough.
    problems.push(...found.filter((item, at) => found.findIndex((other) => other.column === item.column) === at));
  });

  return { ok: true as const, ready, problems, duplicates, newFields };
}
