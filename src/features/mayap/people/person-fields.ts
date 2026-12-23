import { z } from "zod";

// Fields a workspace adds for itself, beyond the built-in ones. Only the name is required; the type is fixed once made.

export const FIELD_TYPES = ["TEXT", "NUMBER", "DATE", "YES_NO"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];
export const FIELD_TYPE_LABELS: Record<FieldType, string> = { TEXT: "Text", NUMBER: "Number", DATE: "Date", YES_NO: "Yes or no" };
export const MAX_FIELDS = 40;

export type FieldDefinition = { id: string; type: FieldType; adminOnly: boolean };

const BUILT_IN = ["name", "first name", "last name", "phone", "email", "notes", "status", "gender", "birthday", "baptism", "baptism date", "team", "teams", "added"];

export const nameKey = (name: string) => name.toLowerCase();

const fieldName = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Give the field a name.")
      .max(40, "That name is too long.")
      .refine((value) => !BUILT_IN.includes(nameKey(value)), "People already have that field."),
  );

type Parsed<T> = { ok: true; data: T } | { ok: false; error: string };

function parse<T>(schema: z.ZodType<T>, body: unknown): Parsed<T> {
  const result = schema.safeParse(body);
  return result.success ? { ok: true, data: result.data } : { ok: false, error: result.error.issues[0]?.message ?? "Check the field." };
}

const newField = z
  .object({ name: fieldName, type: z.enum(FIELD_TYPES), adminOnly: z.boolean().default(false) })
  .transform(({ name, type, adminOnly }) => ({ name, nameKey: nameKey(name), type, adminOnly }));

const fieldChange = z
  .object({ name: fieldName.optional(), adminOnly: z.boolean().optional() })
  .refine((value) => value.name !== undefined || value.adminOnly !== undefined, "Change something first.")
  .transform(({ name, adminOnly }) => ({
    ...(name !== undefined && { name, nameKey: nameKey(name) }),
    ...(adminOnly !== undefined && { adminOnly }),
  }));

export const parseNewField = (body: unknown) => parse(newField, body);
export const parseFieldChange = (body: unknown) => parse(fieldChange, body);

function valueError(type: FieldType, value: string) {
  if (type === "NUMBER") return /^-?\d{1,15}(\.\d{1,6})?$/.test(value) ? null : "Enter a number.";
  if (type === "YES_NO") return value === "yes" || value === "no" ? null : "Choose yes or no.";
  if (type === "DATE") {
    const date = new Date(`${value}T00:00:00Z`);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? null : "Enter a real date.";
  }
  return value.length <= 2000 ? null : "That is too long.";
}

// What to write for one person. Only the fields that were sent are touched, so a save by someone who cannot see an
// admin-only field never wipes it.
export function planFieldValues(fields: FieldDefinition[], input: Record<string, string>, isAdmin: boolean) {
  const known = new Map(fields.filter((field) => isAdmin || !field.adminOnly).map((field) => [field.id, field]));
  const set: { fieldId: string; value: string }[] = [];
  const clear: string[] = [];
  for (const [fieldId, raw] of Object.entries(input)) {
    const field = known.get(fieldId);
    if (!field) return { ok: false as const, error: "That field is no longer available. Close the form and try again." };
    const value = raw.trim();
    if (!value) {
      clear.push(fieldId);
      continue;
    }
    const error = valueError(field.type, value);
    if (error) return { ok: false as const, error };
    set.push({ fieldId, value });
  }
  return { ok: true as const, set, clear };
}
