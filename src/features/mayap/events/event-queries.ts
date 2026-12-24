import { randomUUID } from "node:crypto";
import { memberName } from "@/features/mayap/members/member-view";
import { isTaken } from "@/features/mayap/app/taken";
import prisma from "@/lib/prisma";
import type { WorkspaceContext } from "@/lib/workspace-auth";
import { addDays, daysBetween, DEFAULT_EVENT_TYPES, eventFiles, isManager, mayTakeAttendance, nameKey, todayIn, UPCOMING_DAYS, WEEKLY_DATES, weeklyDates } from "./event-rules";
import type { CheckerChoice, EventDetails, EventFile, EventsData, EventTypeRecord, ReportData, SheetData, Written } from "./event-types";

// Every read and write names the workspace. Callers have already checked membership; the checks here decide
// which events that member may see or change.

const day = (value: Date) => value.toISOString().slice(0, 10);
const at = (value: string) => new Date(`${value}T00:00:00Z`);
const today = () => todayIn(new Date());
const notFound = { ok: false, status: 404, error: "Event not found." } as const;
const managersOnly = { ok: false, status: 403, error: "Only an Owner or Admin can change events." } as const;
const nameOf = (person: { firstName: string; lastName: string }) => `${person.firstName} ${person.lastName}`.trim();
// The column holds JSON, so what comes back is checked like anything else from outside.
const filesOf = (value: unknown): EventFile[] => eventFiles.safeParse(value).data ?? [];
const BY_NAME = [{ firstName: "asc" as const }, { lastName: "asc" as const }];
const LIVE_TEAM = { active: true, serviceOnly: false } as const;

async function listTypes(context: WorkspaceContext): Promise<EventTypeRecord[]> {
  const where = { workspaceId: context.workspaceId };
  // A workspace starts with three types.
  if ((await prisma.eventType.count({ where })) === 0) {
    await prisma.eventType.createMany({ data: DEFAULT_EVENT_TYPES.map((name) => ({ ...where, name, nameKey: name.toLowerCase() })), skipDuplicates: true });
  }
  return prisma.eventType.findMany({ where, select: { id: true, name: true, active: true }, orderBy: [{ createdAt: "asc" }, { name: "asc" }] });
}

async function listCheckers(context: WorkspaceContext): Promise<CheckerChoice[]> {
  const members = await prisma.workspaceMembership.findMany({
    where: { workspaceId: context.workspaceId, status: "ACTIVE" },
    select: { userId: true, user: { select: { email: true, displayName: true } } },
  });
  return members.map((member) => ({ userId: member.userId, name: memberName(member.user) })).sort((a, b) => a.name.localeCompare(b.name));
}

// Owners and Admins see every event; anyone else sees the ones they check.
export async function listEvents(context: WorkspaceContext): Promise<EventsData> {
  const manager = isManager(context.role);
  const now = today();
  const [types, checkers, people, rows] = await Promise.all([
    listTypes(context),
    listCheckers(context),
    prisma.person.count({ where: { workspaceId: context.workspaceId, status: { not: "ARCHIVED" } } }),
    prisma.eventDate.findMany({
      where: { workspaceId: context.workspaceId, cancelledAt: null, date: { lte: at(addDays(now, UPCOMING_DAYS)) }, ...(!manager && { checkerUserId: context.userId }) },
      select: { id: true, typeId: true, date: true, checkerUserId: true, seriesId: true, finishedAt: true, title: true, files: true, type: { select: { name: true } } },
      orderBy: [{ date: "desc" }, { createdAt: "asc" }],
      take: 500,
    }),
  ]);
  const counts = await prisma.attendance.groupBy({ by: ["eventDateId", "present"], where: { eventDateId: { in: rows.map((row) => row.id) } }, _count: true });
  const count = (id: string, present?: boolean) => counts.filter((item) => item.eventDateId === id && (present === undefined || item.present === present)).reduce((sum, item) => sum + item._count, 0);
  const names = new Map(checkers.map((checker) => [checker.userId, checker.name]));
  return {
    today: now,
    canManage: manager,
    types,
    checkers: manager ? checkers : [],
    events: rows.map((row) => ({
      id: row.id,
      typeId: row.typeId,
      type: row.type.name,
      date: day(row.date),
      checkerUserId: row.checkerUserId,
      checker: names.get(row.checkerUserId) ?? "No checker",
      weekly: row.seriesId !== null,
      finished: row.finishedAt !== null,
      present: count(row.id, true),
      // A finished date keeps its own total, so people added later do not change it.
      total: row.finishedAt ? count(row.id) : people,
      title: row.title,
      files: filesOf(row.files).length,
    })),
  };
}

// An event keeps a type that was hidden after it was made.
const typeAndChecker = async (context: WorkspaceContext, typeId: string, checkerUserId: string, keptTypeId?: string): Promise<Written | null> => {
  if (!(await prisma.eventType.count({ where: { id: typeId, workspaceId: context.workspaceId, ...(typeId !== keptTypeId && { active: true }) } }))) return { ok: false, status: 400, error: "Choose a type from the list." };
  if (!(await prisma.workspaceMembership.count({ where: { userId: checkerUserId, workspaceId: context.workspaceId, status: "ACTIVE" } }))) return { ok: false, status: 400, error: "Choose a checker from this workspace." };
  return null;
};

export async function createEvent(context: WorkspaceContext, data: { id?: string; typeId: string; date: string; checkerUserId: string; weekly: boolean }): Promise<Written> {
  if (!isManager(context.role)) return managersOnly;
  const bad = await typeAndChecker(context, data.typeId, data.checkerUserId);
  if (bad) return bad;
  const seriesId = data.weekly ? randomUUID() : null;
  try {
    await prisma.eventDate.createMany({
      data: (data.weekly ? weeklyDates(data.date, WEEKLY_DATES) : [data.date]).map((date, index) => ({
        id: index === 0 ? data.id : undefined,
        workspaceId: context.workspaceId,
        typeId: data.typeId,
        date: at(date),
        checkerUserId: data.checkerUserId,
        seriesId,
        createdByUserId: context.userId,
      })),
    });
  } catch (error) {
    // The same form sent again after a lost answer: all its dates were already added, here and by this member.
    if (data.id && isTaken(error) && (await prisma.eventDate.count({ where: { id: data.id, workspaceId: context.workspaceId, createdByUserId: context.userId } }))) return { ok: true };
    throw error;
  }
  return { ok: true };
}

const findEvent = (context: WorkspaceContext, id: string) => prisma.eventDate.findFirst({ where: { id, workspaceId: context.workspaceId, cancelledAt: null }, include: { type: { select: { name: true } } } });

// "later" means this date and the ones after it in the same weekly run.
async function inScope(context: WorkspaceContext, event: { id: string; seriesId: string | null; date: Date }, scope: "this" | "later") {
  if (scope === "this" || !event.seriesId) return [{ id: event.id, date: event.date }];
  return prisma.eventDate.findMany({ where: { workspaceId: context.workspaceId, seriesId: event.seriesId, cancelledAt: null, date: { gte: event.date } }, select: { id: true, date: true } });
}

export async function updateEvent(context: WorkspaceContext, id: string, data: { typeId?: string; date?: string; checkerUserId: string; scope: "this" | "later" }): Promise<Written> {
  if (!isManager(context.role)) return managersOnly;
  const event = await findEvent(context, id);
  if (!event) return notFound;
  const bad = await typeAndChecker(context, data.typeId ?? event.typeId, data.checkerUserId, event.typeId);
  if (bad) return bad;
  const shift = data.date ? daysBetween(day(event.date), data.date) : 0;
  const targets = await inScope(context, event, data.scope);
  await prisma.$transaction(targets.map((target) => prisma.eventDate.update({ where: { id: target.id }, data: { typeId: data.typeId, checkerUserId: data.checkerUserId, ...(shift !== 0 && { date: at(addDays(day(target.date), shift)) }) } })));
  return { ok: true };
}

// Cancelled, never deleted: the marks stay.
export async function cancelEvent(context: WorkspaceContext, id: string, scope: "this" | "later"): Promise<Written> {
  if (!isManager(context.role)) return managersOnly;
  const event = await findEvent(context, id);
  if (!event) return notFound;
  const targets = await inScope(context, event, scope);
  await prisma.eventDate.updateMany({ where: { id: { in: targets.map((target) => target.id) }, workspaceId: context.workspaceId }, data: { cancelledAt: new Date() } });
  return { ok: true };
}

// An event this member may take attendance for. Someone else's looks the same as a missing one.
async function takable(context: WorkspaceContext, id: string) {
  const event = await findEvent(context, id);
  return event && mayTakeAttendance(context, event.checkerUserId) ? event : null;
}

// Attendance is only taken on the day or after it.
async function open(context: WorkspaceContext, id: string): Promise<Written<{ event: NonNullable<Awaited<ReturnType<typeof takable>>> }>> {
  const event = await takable(context, id);
  if (!event) return notFound;
  if (day(event.date) > today()) return { ok: false, status: 409, error: "Attendance opens on the day of the event." };
  return { ok: true, event };
}

// A finished date lists the people it counted. An open one also lists everyone who is not archived.
const expected = (context: WorkspaceContext, event: { id: string; finishedAt: Date | null }) => ({
  workspaceId: context.workspaceId,
  OR: [{ attendance: { some: { eventDateId: event.id } } }, ...(event.finishedAt ? [] : [{ status: { not: "ARCHIVED" as const } }])],
});

export async function getSheet(context: WorkspaceContext, id: string): Promise<SheetData | null> {
  const event = await takable(context, id);
  if (!event) return null;
  const earlier = await prisma.eventDate.findMany({
    where: { workspaceId: context.workspaceId, typeId: event.typeId, cancelledAt: null, date: { lt: event.date } },
    select: { id: true },
    orderBy: { date: "desc" },
    take: 2,
  });
  const ids = [event.id, ...earlier.map((item) => item.id)];
  const [people, teams, checkers] = await Promise.all([
    prisma.person.findMany({
      where: expected(context, event),
      select: {
        id: true,
        firstName: true,
        lastName: true,
        ministries: { where: { ministry: LIVE_TEAM }, select: { ministry: { select: { id: true, label: true } } } },
        attendance: { where: { eventDateId: { in: ids } }, select: { eventDateId: true, present: true } },
      },
      orderBy: BY_NAME,
    }),
    prisma.ministry.findMany({ where: { workspaceId: context.workspaceId, ...LIVE_TEAM }, select: { id: true, label: true }, orderBy: { label: "asc" } }),
    listCheckers(context),
  ]);
  return {
    id: event.id,
    type: event.type.name,
    date: day(event.date),
    checker: checkers.find((item) => item.userId === event.checkerUserId)?.name ?? "No checker",
    title: event.title,
    details: event.details,
    files: filesOf(event.files),
    finished: event.finishedAt !== null,
    future: day(event.date) > today(),
    teams: teams.map((team) => ({ id: team.id, name: team.label })),
    people: people.map((person) => {
      const mark = (eventDateId: string) => person.attendance.find((item) => item.eventDateId === eventDateId)?.present;
      return {
        id: person.id,
        name: nameOf(person),
        teamIds: person.ministries.map((item) => item.ministry.id),
        team: person.ministries[0]?.ministry.label ?? "",
        present: mark(event.id) ?? null,
        lastTwo: [...earlier].reverse().map((item) => mark(item.id) === true),
      };
    }),
  };
}

// Any time, before or after the day: a plan comes first and a report comes later.
export async function saveDetails(context: WorkspaceContext, id: string, data: EventDetails): Promise<Written> {
  const event = await takable(context, id);
  if (!event) return notFound;
  await prisma.eventDate.update({ where: { id: event.id }, data: { title: data.title, details: data.details, files: data.files } });
  return { ok: true };
}

export async function setMark(context: WorkspaceContext, id: string, personId: string, present: boolean | null): Promise<Written> {
  const result = await open(context, id);
  if (!result.ok) return result;
  if (!(await prisma.person.count({ where: { id: personId, ...expected(context, result.event) } }))) return { ok: false, status: 404, error: "That person is not on this list." };
  if (present === null && result.event.finishedAt) return { ok: false, status: 400, error: "A finished event needs Present or Absent." };
  if (present === null) {
    await prisma.attendance.deleteMany({ where: { eventDateId: id, personId } });
  } else {
    await prisma.attendance.upsert({
      where: { eventDateId_personId: { eventDateId: id, personId } },
      create: { eventDateId: id, personId, present, markedByUserId: context.userId },
      update: { present, markedByUserId: context.userId },
    });
  }
  return { ok: true };
}

// Fills the gaps only: a mark that is already there is never changed.
async function fill(context: WorkspaceContext, event: { id: string; finishedAt: Date | null }, present: boolean, personIds?: string[]) {
  const people = await prisma.person.findMany({ where: { ...expected(context, event), ...(personIds && { id: { in: personIds } }) }, select: { id: true } });
  await prisma.attendance.createMany({ data: people.map((person) => ({ eventDateId: event.id, personId: person.id, present, markedByUserId: context.userId })), skipDuplicates: true });
}

export async function markAll(context: WorkspaceContext, id: string, personIds: string[]): Promise<Written> {
  const result = await open(context, id);
  if (!result.ok) return result;
  await fill(context, result.event, true, personIds);
  return { ok: true };
}

export async function finishEvent(context: WorkspaceContext, id: string): Promise<Written> {
  const result = await open(context, id);
  if (!result.ok) return result;
  await fill(context, result.event, false);
  await prisma.eventDate.update({ where: { id }, data: { finishedAt: result.event.finishedAt ?? new Date() } });
  return { ok: true };
}

export async function addVisitor(context: WorkspaceContext, id: string, data: { id?: string; firstName: string; lastName: string; teamId: string | null }): Promise<Written> {
  const result = await open(context, id);
  if (!result.ok) return result;
  if (data.teamId && !(await prisma.ministry.count({ where: { id: data.teamId, workspaceId: context.workspaceId, ...LIVE_TEAM } }))) return { ok: false, status: 400, error: "Choose a team from the list." };
  // The same form sent again after a lost answer: this visitor was already added, here and by this member.
  const already = async () => Boolean(data.id && (await prisma.person.count({ where: { id: data.id, workspaceId: context.workspaceId, createdByUserId: context.userId } })));
  if (await already()) return { ok: true };
  const name = { firstName: data.firstName, lastName: data.lastName };
  const key = nameKey(name.firstName, name.lastName);
  const known = await prisma.person.findMany({ where: { workspaceId: context.workspaceId, status: { not: "ARCHIVED" } }, select: { firstName: true, lastName: true } });
  if (known.some((person) => nameKey(person.firstName, person.lastName) === key)) return { ok: false, status: 409, error: "Someone with that name is already on the list." };
  try {
    await prisma.person.create({
      data: {
        id: data.id,
        workspaceId: context.workspaceId,
        ...name,
        status: "VISITOR",
        createdByUserId: context.userId,
        updatedByUserId: context.userId,
        ...(data.teamId && { ministries: { create: { ministryId: data.teamId } } }),
        attendance: { create: { eventDateId: id, present: true, markedByUserId: context.userId } },
      },
    });
  } catch (error) {
    if (isTaken(error) && (await already())) return { ok: true };
    throw error;
  }
  return { ok: true };
}

export async function createType(context: WorkspaceContext, name: string): Promise<Written> {
  if (!isManager(context.role)) return managersOnly;
  const nameKey = name.toLowerCase();
  if (await prisma.eventType.count({ where: { workspaceId: context.workspaceId, nameKey } })) return { ok: false, status: 409, error: "That type already exists." };
  await prisma.eventType.create({ data: { workspaceId: context.workspaceId, name, nameKey } });
  return { ok: true };
}

export async function updateType(context: WorkspaceContext, id: string, data: { name?: string; active?: boolean }): Promise<Written> {
  if (!isManager(context.role)) return managersOnly;
  if (!(await prisma.eventType.count({ where: { id, workspaceId: context.workspaceId } }))) return { ok: false, status: 404, error: "Type not found." };
  const nameKey = data.name?.toLowerCase();
  if (nameKey && (await prisma.eventType.count({ where: { workspaceId: context.workspaceId, nameKey, id: { not: id } } }))) return { ok: false, status: 409, error: "That type already exists." };
  await prisma.eventType.update({ where: { id }, data: { name: data.name, nameKey, active: data.active } });
  return { ok: true };
}

// Everyone's attendance over time, so it is for Owners and Admins. Only finished dates count.
export async function getReport(context: WorkspaceContext, typeId: string, length: number): Promise<ReportData | null> {
  if (!isManager(context.role)) return null;
  const types = await listTypes(context);
  const type = types.find((item) => item.id === typeId) ?? types[0];
  const dates = (
    await prisma.eventDate.findMany({
      where: { workspaceId: context.workspaceId, typeId: type?.id ?? "", cancelledAt: null, finishedAt: { not: null } },
      select: { id: true, date: true },
      orderBy: { date: "desc" },
      take: length,
    })
  ).reverse();
  const ids = dates.map((item) => item.id);
  const people = await prisma.person.findMany({
    where: { workspaceId: context.workspaceId, OR: [{ status: { not: "ARCHIVED" } }, { attendance: { some: { eventDateId: { in: ids } } } }] },
    select: { id: true, firstName: true, lastName: true, attendance: { where: { eventDateId: { in: ids } }, select: { eventDateId: true, present: true } } },
    orderBy: BY_NAME,
  });
  const rows = people.map((person) => ({ id: person.id, name: nameOf(person), marks: ids.map((id) => person.attendance.find((item) => item.eventDateId === id)?.present ?? null) }));
  return {
    types,
    typeId: type?.id ?? "",
    dates: dates.map((item, index) => ({ id: item.id, date: day(item.date), present: rows.filter((row) => row.marks[index] === true).length })),
    people: rows,
  };
}
