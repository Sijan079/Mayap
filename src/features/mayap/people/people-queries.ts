import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { addedLabel, birthdayLabel, fullName, statusLabel, teamsLabel, type ListParams } from "./people-view";
import type { PeopleListResult, PersonDetailRecord, PersonListItem, TeamsResult } from "./people-types";

const PERSON_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  status: true,
  birthdate: true,
  createdAt: true,
  ministries: { select: { ministry: { select: { id: true, label: true } } } },
} satisfies Prisma.PersonSelect;

type PersonRow = Prisma.PersonGetPayload<{ select: typeof PERSON_SELECT }>;

function toListItem(row: PersonRow): PersonListItem {
  return {
    id: row.id,
    name: fullName(row.firstName, row.lastName),
    teamIds: row.ministries.map((link) => link.ministry.id),
    team: teamsLabel(row.ministries.map((link) => link.ministry.label)),
    status: statusLabel(row.status),
    added: addedLabel(row.createdAt),
  };
}

export async function listPeople(context: WorkspaceContext, params: ListParams): Promise<PeopleListResult> {
  const where: Prisma.PersonWhereInput = { workspaceId: context.workspaceId, status: { not: "ARCHIVED" } };
  if (params.teamId) where.ministries = { some: { ministryId: params.teamId, ministry: { workspaceId: context.workspaceId } } };
  const tokens = params.search.split(/\s+/).filter(Boolean).slice(0, 5);
  if (tokens.length) {
    where.AND = tokens.map((token) => ({
      OR: [
        { firstName: { contains: token, mode: "insensitive" } },
        { lastName: { contains: token, mode: "insensitive" } },
      ],
    }));
  }
  const [total, rows] = await Promise.all([
    prisma.person.count({ where }),
    prisma.person.findMany({
      where,
      select: PERSON_SELECT,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
  ]);
  return { items: rows.map(toListItem), total, page: params.page, pageSize: params.pageSize };
}

export async function getPerson(context: WorkspaceContext, id: string): Promise<PersonDetailRecord | null> {
  const row = await prisma.person.findFirst({ where: { id, workspaceId: context.workspaceId, status: { not: "ARCHIVED" } }, select: PERSON_SELECT });
  return row ? { ...toListItem(row), birthday: birthdayLabel(row.birthdate) } : null;
}

export async function listTeams(context: WorkspaceContext): Promise<TeamsResult> {
  const activePerson = { person: { status: { not: "ARCHIVED" as const } } };
  const [ministries, noTeam] = await Promise.all([
    prisma.ministry.findMany({
      where: { workspaceId: context.workspaceId, active: true, serviceOnly: false },
      orderBy: { label: "asc" },
      select: {
        id: true,
        label: true,
        leader: { select: { firstName: true, lastName: true } },
        _count: { select: { members: { where: activePerson } } },
      },
    }),
    prisma.person.count({ where: { workspaceId: context.workspaceId, status: { not: "ARCHIVED" }, ministries: { none: {} } } }),
  ]);
  return {
    teams: ministries.map((ministry) => ({
      id: ministry.id,
      name: ministry.label,
      people: ministry._count.members,
      leader: ministry.leader ? fullName(ministry.leader.firstName, ministry.leader.lastName) : null,
    })),
    noTeam,
  };
}
