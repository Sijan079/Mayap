import type { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { addedLabel, birthdayLabel, fullName, statusLabel, teamsLabel, type ListParams } from "./people-view";
import { resolveBaptism } from "../../people/person-validation";
import type { CreatePersonData, UpdatePersonData } from "./person-input";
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
  const where: Prisma.PersonWhereInput = { workspaceId: context.workspaceId, status: params.archived ? "ARCHIVED" : { not: "ARCHIVED" } };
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

const DETAIL_SELECT = {
  ...PERSON_SELECT,
  gender: true,
  baptismStatus: true,
  baptismDate: true,
  phone: true,
  email: true,
  notes: true,
} satisfies Prisma.PersonSelect;

const isoDate = (date: Date | null) => (date ? date.toISOString().slice(0, 10) : "");
const toDate = (value: string | null) => (value ? new Date(`${value}T00:00:00Z`) : null);

// Phone, email and notes are read here, for one person, and never in the list.
export async function getPerson(context: WorkspaceContext, id: string): Promise<PersonDetailRecord | null> {
  const row = await prisma.person.findFirst({ where: { id, workspaceId: context.workspaceId, status: { not: "ARCHIVED" } }, select: DETAIL_SELECT });
  if (!row) return null;
  return {
    ...toListItem(row),
    birthday: birthdayLabel(row.birthdate),
    firstName: row.firstName,
    lastName: row.lastName,
    statusCode: row.status,
    gender: row.gender,
    birthdate: isoDate(row.birthdate),
    baptismStatus: row.baptismStatus,
    baptismDate: isoDate(row.baptismDate),
    phone: row.phone ?? "",
    email: row.email ?? "",
    notes: row.notes ?? "",
  };
}

export type WriteResult = { ok: true; id?: string } | { ok: false; status: 400 | 404; error: string };
const BAD_TEAMS: WriteResult = { ok: false, status: 400, error: "Choose teams from this workspace." };
const NOT_FOUND: WriteResult = { ok: false, status: 404, error: "Person not found." };

// Only teams of this workspace that people can belong to. An id from another church never links.
async function teamsAreValid(client: Prisma.TransactionClient, context: WorkspaceContext, ids: string[]) {
  if (ids.length === 0) return true;
  const found = await client.ministry.count({ where: { id: { in: ids }, workspaceId: context.workspaceId, active: true, serviceOnly: false } });
  return found === ids.length;
}

export async function createPerson(context: WorkspaceContext, data: CreatePersonData): Promise<WriteResult> {
  return prisma.$transaction(async (tx) => {
    if (!(await teamsAreValid(tx, context, data.ministryIds))) return BAD_TEAMS;
    const person = await tx.person.create({
      data: {
        workspaceId: context.workspaceId,
        firstName: data.firstName,
        lastName: data.lastName,
        status: data.status,
        gender: data.gender,
        birthdate: toDate(data.birthdate),
        baptismStatus: data.baptismStatus,
        baptismDate: toDate(data.baptismDate),
        phone: data.phone,
        email: data.email,
        notes: data.notes,
        createdByUserId: context.userId,
        updatedByUserId: context.userId,
        ministries: { create: data.ministryIds.map((ministryId) => ({ ministryId })) },
      },
      select: { id: true },
    });
    return { ok: true as const, id: person.id };
  });
}

export async function updatePerson(context: WorkspaceContext, id: string, data: UpdatePersonData): Promise<WriteResult> {
  return prisma.$transaction(async (tx) => {
    const current = await tx.person.findFirst({ where: { id, workspaceId: context.workspaceId, status: { not: "ARCHIVED" } }, select: { baptismStatus: true } });
    if (!current) return NOT_FOUND;
    const baptism = resolveBaptism(current.baptismStatus, { baptismStatus: data.baptismStatus, baptismDate: data.baptismDate });
    if (!baptism.ok) return { ok: false as const, status: 400 as const, error: baptism.error };
    if (data.ministryIds && !(await teamsAreValid(tx, context, data.ministryIds))) return BAD_TEAMS;

    const changed = await tx.person.updateMany({
      where: { id, workspaceId: context.workspaceId },
      data: {
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.gender !== undefined && { gender: data.gender }),
        ...(data.birthdate !== undefined && { birthdate: toDate(data.birthdate) }),
        ...(data.baptismStatus !== undefined && { baptismStatus: baptism.baptismStatus }),
        ...(baptism.baptismDate !== undefined && { baptismDate: toDate(baptism.baptismDate) }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.notes !== undefined && { notes: data.notes }),
        updatedByUserId: context.userId,
      },
    });
    if (changed.count === 0) return NOT_FOUND;
    if (data.ministryIds) {
      await tx.personMinistry.deleteMany({ where: { personId: id } });
      await tx.personMinistry.createMany({ data: data.ministryIds.map((ministryId) => ({ personId: id, ministryId })) });
    }
    return { ok: true as const, id };
  });
}

// Archive keeps the record and its history; restore brings the person back as Regular.
export async function setPersonArchived(context: WorkspaceContext, id: string, archived: boolean): Promise<WriteResult> {
  const changed = await prisma.person.updateMany({
    where: { id, workspaceId: context.workspaceId, status: archived ? { not: "ARCHIVED" } : "ARCHIVED" },
    data: { status: archived ? "ARCHIVED" : "REGULAR", updatedByUserId: context.userId },
  });
  return changed.count === 0 ? NOT_FOUND : { ok: true, id };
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
        leader: { select: { firstName: true, lastName: true, status: true } },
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
      leader: ministry.leader && ministry.leader.status !== "ARCHIVED" ? fullName(ministry.leader.firstName, ministry.leader.lastName) : null,
    })),
    noTeam,
  };
}
