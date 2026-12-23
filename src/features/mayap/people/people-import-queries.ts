import { randomUUID } from "node:crypto";
import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { listFields } from "./person-field-queries";
import { planImport, type ImportRequest } from "./person-import";

async function loadWorkspace(context: WorkspaceContext) {
  const [fields, teams, existing] = await Promise.all([
    listFields(context),
    prisma.ministry.findMany({ where: { workspaceId: context.workspaceId, active: true, serviceOnly: false }, select: { id: true, label: true } }),
    prisma.person.findMany({ where: { workspaceId: context.workspaceId }, select: { firstName: true, lastName: true, email: true } }),
  ]);
  return { fields, teams: teams.map((team) => ({ id: team.id, name: team.label })), existing };
}

const toDate = (value: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null);

// The preview and the save run the same plan; only the save writes.
export async function importPeople(context: WorkspaceContext, request: ImportRequest, dryRun: boolean) {
  const plan = planImport(request, await loadWorkspace(context));
  if (!plan.ok) return plan;
  // Names stay reserved by archived fields, which the plan cannot see.
  if (plan.newFields.length) {
    const clash = await prisma.personField.findFirst({ where: { workspaceId: context.workspaceId, nameKey: { in: plan.newFields.map((field) => field.nameKey) } }, select: { name: true } });
    if (clash) return { ok: false as const, error: `There is already a field called ${clash.name}. It may be archived.` };
  }
  const preview = { ok: true as const, ready: plan.ready.length, problems: plan.problems, duplicates: plan.duplicates, added: 0 };
  if (dryRun || plan.ready.length === 0) return preview;

  const workspaceId = context.workspaceId;
  const fieldIds = new Map(plan.newFields.map((field) => [field.column, randomUUID()]));
  const people = plan.ready.map((entry) => ({ ...entry, id: randomUUID() }));
  const columnTarget = (at: number) => fieldIds.get(at) ?? request.columns[at].to;

  // All or nothing, in a few large writes.
  await prisma.$transaction([
    prisma.personField.createMany({
      data: plan.newFields.map(({ column, name, nameKey, type, adminOnly }) => ({ id: fieldIds.get(column), workspaceId, name, nameKey, type, adminOnly, createdByUserId: context.userId })),
    }),
    prisma.person.createMany({
      data: people.map(({ id, person }) => ({
        id,
        workspaceId,
        firstName: person.firstName,
        lastName: person.lastName,
        status: person.status,
        gender: person.gender,
        birthdate: toDate(person.birthdate),
        baptismStatus: person.baptismStatus,
        baptismDate: toDate(person.baptismDate),
        phone: person.phone,
        email: person.email,
        notes: person.notes,
        createdByUserId: context.userId,
        updatedByUserId: context.userId,
      })),
    }),
    prisma.personMinistry.createMany({ data: people.flatMap(({ id, person }) => person.ministryIds.map((ministryId) => ({ personId: id, ministryId }))) }),
    prisma.personFieldValue.createMany({ data: people.flatMap(({ id, values }) => values.map((entry) => ({ personId: id, fieldId: columnTarget(entry.column), value: entry.value }))) }),
  ]);
  return { ...preview, added: people.length };
}
