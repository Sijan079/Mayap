import { z } from "zod";

export const MAX_TEAM_PEOPLE = 2000;

const teamName = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Give the team a name.")
      .max(60, "That name is too long.")
      .refine((value) => !/[,;]/.test(value), "Leave out commas and semicolons.")
      .refine((value) => value.toLowerCase() !== "no team", "Choose another name."),
  );

const leaderId = z.uuid("Choose a person from the list.").nullable();
const newTeam = z.object({ name: teamName, leaderId: leaderId.default(null) });
const teamChange = z
  .object({ name: teamName.optional(), leaderId: leaderId.optional() })
  .refine((value) => value.name !== undefined || value.leaderId !== undefined, "Change something first.");
const teamPeople = z.object({
  personIds: z.array(z.uuid()).min(1, "Choose people first.").max(MAX_TEAM_PEOPLE, "Too many people at once.").transform((ids) => Array.from(new Set(ids))),
});

type Parsed<T> = { ok: true; data: T } | { ok: false; error: string };
function parse<T>(schema: z.ZodType<T>, body: unknown): Parsed<T> {
  const result = schema.safeParse(body);
  return result.success ? { ok: true, data: result.data } : { ok: false, error: result.error.issues[0]?.message ?? "Check the team." };
}

export const parseNewTeam = (body: unknown) => parse(newTeam, body);
export const parseTeamChange = (body: unknown) => parse(teamChange, body);
export function parseTeamPeople(body: unknown): Parsed<string[]> {
  const result = parse(teamPeople, body);
  return result.ok ? { ok: true, data: result.data.personIds } : result;
}
