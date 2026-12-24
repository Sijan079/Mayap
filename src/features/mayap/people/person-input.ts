import { z } from "zod";

// What a caller may send when adding or editing a person. Anything else (workspace, audit fields) is dropped.
// A person is never archived here: that has its own route.

export const EDITABLE_STATUSES = ["VISITOR", "REGULAR", "MEMBER", "INACTIVE"] as const;
const BAPTISM_STATUSES = ["BAPTIZED", "NOT_BAPTIZED", "UNKNOWN"] as const;
const GENDERS = ["MALE", "FEMALE"] as const;

function isPlausibleDate(value: string) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) return false;
  return date.getUTCFullYear() >= 1900 && date.getTime() <= Date.now();
}

// An empty or blank box means "none".
const blankToNull = (value: unknown) => (typeof value === "string" && value.trim() === "" ? null : value);

const dateOnly = z.preprocess(
  blankToNull,
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid date.").refine(isPlausibleDate, "Enter a real date that is not in the future.").nullable(),
);

const phone = z.preprocess(
  blankToNull,
  z
    .string()
    .trim()
    .max(32, "That phone number is too long.")
    .regex(/^[0-9+()\-.\s]+$/, "Use digits, spaces and + - ( ) only.")
    .refine((value) => value.replace(/\D/g, "").length >= 5, "That phone number is too short.")
    .nullable(),
);

const email = z.preprocess(
  (value) => blankToNull(typeof value === "string" ? value.trim().toLowerCase() : value),
  z.email("Enter a valid email.").max(254, "That email is too long.").nullable(),
);

const notes = z.preprocess(blankToNull, z.string().trim().max(2000, "Notes can be up to 2000 characters.").nullable());

const custom = z.record(z.uuid(), z.string().max(2000, "That is too long.")).refine((value) => Object.keys(value).length <= 100, "Too many fields.");

const name = (label: string) => z.string().trim().min(1, `${label} is required.`).max(80, `${label} is too long.`);

const ministryIds = z
  .array(z.uuid("Choose a team from the list."))
  .max(30, "Too many teams.")
  .transform((ids) => Array.from(new Set(ids)));

const shape = {
  firstName: name("First name"),
  lastName: name("Last name"),
  status: z.enum(EDITABLE_STATUSES),
  gender: z.preprocess(blankToNull, z.enum(GENDERS).nullable()),
  birthdate: dateOnly,
  baptismStatus: z.enum(BAPTISM_STATUSES),
  baptismDate: dateOnly,
  phone,
  email,
  notes,
  ministryIds,
  custom,
};

function checkBaptism(value: { baptismStatus?: string; baptismDate?: string | null }, context: z.RefinementCtx) {
  if (value.baptismDate && value.baptismStatus !== undefined && value.baptismStatus !== "BAPTIZED") {
    context.addIssue({ code: "custom", path: ["baptismDate"], message: "A baptism date needs a Baptized status." });
  }
}

const createSchema = z
  .object({
    // Made by the form, so the same form sent twice is one person.
    id: z.uuid("Reload the page and try again.").optional(),
    firstName: shape.firstName,
    lastName: shape.lastName,
    status: shape.status.default("REGULAR"),
    gender: shape.gender.default(null),
    birthdate: shape.birthdate.default(null),
    baptismStatus: shape.baptismStatus.default("UNKNOWN"),
    baptismDate: shape.baptismDate.default(null),
    phone: shape.phone.default(null),
    email: shape.email.default(null),
    notes: shape.notes.default(null),
    ministryIds: shape.ministryIds.default([]),
    custom: shape.custom.default({}),
  })
  .superRefine(checkBaptism)
  .superRefine((value, context) => {
    if (value.baptismDate && value.baptismStatus !== "BAPTIZED") {
      context.addIssue({ code: "custom", path: ["baptismDate"], message: "A baptism date needs a Baptized status." });
    }
  });

const updateSchema = z
  .object(shape)
  .partial()
  .superRefine(checkBaptism)
  .refine((value) => Object.keys(value).length > 0, "Change at least one field.");

export type CreatePersonData = z.infer<typeof createSchema>;
export type UpdatePersonData = z.infer<typeof updateSchema>;

export function parsePersonInput(body: unknown, mode: "create"): { ok: true; data: CreatePersonData } | { ok: false; error: string };
export function parsePersonInput(body: unknown, mode: "update"): { ok: true; data: UpdatePersonData } | { ok: false; error: string };
export function parsePersonInput(body: unknown, mode: "create" | "update") {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return { ok: false as const, error: "Send the person's details." };
  const parsed = (mode === "create" ? createSchema : updateSchema).safeParse(body);
  if (!parsed.success) return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Check the details." };
  return { ok: true as const, data: parsed.data };
}
