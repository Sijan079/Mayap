import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { ministryCodeFromLabel } from "../../ministries/ministry-validation";

// Teams are the workspace's ministries that people can belong to. They are archived, never deleted,
// so services keep their label and a restored team has its people back.
export type TeamWrite = { ok: true; id: string; added?: number } | { ok: false; status: 400 | 404 | 409; error: string };

const NOT_FOUND: TeamWrite = { ok: false, status: 404, error: "Team not found." };
const BAD_LEADER: TeamWrite = { ok: false, status: 400, error: "Choose a person from this workspace." };
const TAKEN: TeamWrite = { ok: false, status: 409, error: "A team with that name already exists. It may be archived." };

const ownTeam = (context: WorkspaceContext, id: string) => ({ id, workspaceId: context.workspaceId, serviceOnly: false });

// Import matches teams by name, so two may not share one.
const nameTaken = async (context: WorkspaceContext, name: string, except?: string) =>
  (await prisma.ministry.count({ where: { workspaceId: context.workspaceId, label: { equals: name, mode: "insensitive" }, ...(except && { id: { not: except } }) } })) > 0;

const activePeople = (context: WorkspaceContext, ids: string[]) =>
  prisma.person.count({ where: { id: { in: ids }, workspaceId: context.workspaceId, status: { not: "ARCHIVED" } } });

export async function createTeam(context: WorkspaceContext, data: { name: string; leaderId: string | null }): Promise<TeamWrite> {
  if (await nameTaken(context, data.name)) return TAKEN;
  if (data.leaderId && (await activePeople(context, [data.leaderId])) !== 1) return BAD_LEADER;
  const codes = await prisma.ministry.findMany({ where: { workspaceId: context.workspaceId }, select: { code: true } });
  const team = await prisma.ministry.create({
    data: {
      workspaceId: context.workspaceId,
      code: ministryCodeFromLabel(data.name, codes.map((item) => item.code)),
      label: data.name,
      leaderId: data.leaderId,
      // A leader is always in the team.
      ...(data.leaderId && { members: { create: { personId: data.leaderId } } }),
    },
    select: { id: true },
  });
  return { ok: true, id: team.id };
}

export async function updateTeam(context: WorkspaceContext, id: string, data: { name?: string; leaderId?: string | null }): Promise<TeamWrite> {
  if (!(await prisma.ministry.count({ where: { ...ownTeam(context, id), active: true } }))) return NOT_FOUND;
  if (data.name !== undefined && (await nameTaken(context, data.name, id))) return TAKEN;
  if (data.leaderId && (await activePeople(context, [data.leaderId])) !== 1) return BAD_LEADER;
  await prisma.$transaction([
    prisma.ministry.update({ where: { id }, data: { label: data.name, leaderId: data.leaderId } }),
    ...(data.leaderId ? [prisma.personMinistry.createMany({ data: [{ personId: data.leaderId, ministryId: id }], skipDuplicates: true })] : []),
  ]);
  return { ok: true, id };
}

export async function setTeamArchived(context: WorkspaceContext, id: string, archived: boolean): Promise<TeamWrite> {
  const changed = await prisma.ministry.updateMany({ where: { ...ownTeam(context, id), active: archived }, data: { active: !archived } });
  return changed.count === 0 ? NOT_FOUND : { ok: true, id };
}

// Adds to the teams people already have; it never replaces them.
export async function addPeopleToTeam(context: WorkspaceContext, id: string, personIds: string[]): Promise<TeamWrite> {
  if (!(await prisma.ministry.count({ where: { ...ownTeam(context, id), active: true } }))) return NOT_FOUND;
  if ((await activePeople(context, personIds)) !== personIds.length) return { ok: false, status: 400, error: "Some of those people are no longer there. Reload and try again." };
  const created = await prisma.personMinistry.createMany({ data: personIds.map((personId) => ({ personId, ministryId: id })), skipDuplicates: true });
  return { ok: true, id, added: created.count };
}

// For the leader picker.
export async function listLeaderChoices(context: WorkspaceContext) {
  const people = await prisma.person.findMany({
    where: { workspaceId: context.workspaceId, status: { not: "ARCHIVED" } },
    select: { id: true, firstName: true, lastName: true },
    orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
  });
  return people.map((person) => ({ id: person.id, name: `${person.firstName} ${person.lastName}`.trim() }));
}
