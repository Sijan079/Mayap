import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { MAX_FIELDS, type parseFieldChange, type parseNewField } from "./person-fields";
import type { PersonFieldRecord } from "./people-types";

export const isFieldManager = (context: WorkspaceContext) => context.role === "OWNER" || context.role === "ADMIN";

type Data<T> = T extends { ok: true; data: infer D } ? D : never;
export type FieldResult = { ok: true; field: PersonFieldRecord } | { ok: false; status: 400 | 404 | 409; error: string };
const SELECT = { id: true, name: true, type: true, adminOnly: true } as const;
const TAKEN: FieldResult = { ok: false, status: 409, error: "A field with that name already exists. It may be archived." };
const NOT_FOUND: FieldResult = { ok: false, status: 404, error: "Field not found." };
const isTaken = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

// Admin-only fields are left out for everyone else here, on the server.
export async function listFields(context: WorkspaceContext, archived = false): Promise<PersonFieldRecord[]> {
  return prisma.personField.findMany({
    where: { workspaceId: context.workspaceId, archivedAt: archived ? { not: null } : null, ...(isFieldManager(context) ? {} : { adminOnly: false }) },
    select: SELECT,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
}

export async function createField(context: WorkspaceContext, data: Data<ReturnType<typeof parseNewField>>): Promise<FieldResult> {
  const count = await prisma.personField.count({ where: { workspaceId: context.workspaceId, archivedAt: null } });
  if (count >= MAX_FIELDS) return { ok: false, status: 400, error: `A workspace can have up to ${MAX_FIELDS} fields.` };
  try {
    const field = await prisma.personField.create({ data: { ...data, workspaceId: context.workspaceId, createdByUserId: context.userId }, select: SELECT });
    return { ok: true, field };
  } catch (error) {
    if (isTaken(error)) return TAKEN;
    throw error;
  }
}

async function change(context: WorkspaceContext, id: string, where: Prisma.PersonFieldWhereInput, data: Prisma.PersonFieldUpdateManyMutationInput): Promise<FieldResult> {
  try {
    const changed = await prisma.personField.updateMany({ where: { ...where, id, workspaceId: context.workspaceId }, data });
    if (changed.count === 0) return NOT_FOUND;
  } catch (error) {
    if (isTaken(error)) return TAKEN;
    throw error;
  }
  const field = await prisma.personField.findFirst({ where: { id, workspaceId: context.workspaceId }, select: SELECT });
  return field ? { ok: true, field } : NOT_FOUND;
}

export const updateField = (context: WorkspaceContext, id: string, data: Data<ReturnType<typeof parseFieldChange>>) => change(context, id, { archivedAt: null }, data);

// Archived fields are hidden, never deleted: what people had in them comes back on restore.
export const setFieldArchived = (context: WorkspaceContext, id: string, archived: boolean) =>
  change(context, id, { archivedAt: archived ? null : { not: null } }, { archivedAt: archived ? new Date() : null });
