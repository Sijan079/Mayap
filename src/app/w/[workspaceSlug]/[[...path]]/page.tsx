import { notFound, redirect } from "next/navigation";
import { pickerSettings } from "@/lib/picker-settings";
import prisma from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/security-context";
import PeopleScreen from "@/features/mayap/app/people-screen";
import TeamsScreen from "@/features/mayap/app/teams-screen";
import EventsScreen from "@/features/mayap/events/events-screen";
import AttendanceScreen from "@/features/mayap/events/attendance-screen";
import ReportScreen from "@/features/mayap/events/report-screen";
import { listInvites } from "@/features/mayap/members/invite-queries";
import { listMembers } from "@/features/mayap/members/member-queries";
import { getReport, getSheet, listEvents } from "@/features/mayap/events/event-queries";
import SettingsScreen from "@/features/mayap/app/settings-screen";
import { canViewPeople, loadPeoplePermissions, requireMayapPeopleView } from "@/features/mayap/people/people-access";
import { listPeople, listTeams } from "@/features/mayap/people/people-queries";
import { ARCHIVED_FILTER, DEFAULT_PAGE_SIZE, peopleFilter } from "@/features/mayap/people/people-view";

type PageProps = {
  params: Promise<{ workspaceSlug: string; path?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// Every screen reads the database. The old modules (Services, Songs,
// Media Tools, Events, Announcements, Site, Captions) are hidden here; their code and data are kept.
export default async function WorkspacePathPage({ params, searchParams }: PageProps) {
  const { workspaceSlug, path = [] } = await params;
  const route = path.join("/");
  const context = await requireWorkspaceContext(workspaceSlug).catch(() => null);
  if (!context) notFound();

  // Any member may open Events: what they see and change is decided per event, so a checker needs no People grant.
  if (path[0] === "events") {
    if (path.length > 2) notFound();
    return path[1] ? <AttendanceScreen workspaceSlug={workspaceSlug} initial={await getSheet(context, path[1])} picker={pickerSettings(process.env)} /> : <EventsScreen workspaceSlug={workspaceSlug} initial={await listEvents(context)} />;
  }
  if (route === "attendance") {
    const report = await getReport(context, "", 4);
    if (!report) notFound();
    return <ReportScreen workspaceSlug={workspaceSlug} initial={report} />;
  }

  switch (route) {
    case "":
    case "dashboard":
      redirect(`/w/${encodeURIComponent(workspaceSlug)}/${(await canViewPeople(context)) ? "people" : "events"}`);
    case "people": {
      const people = await requireMayapPeopleView(workspaceSlug).catch(() => null);
      if (!people) notFound();
      const [{ teams }, permissions, { team }] = await Promise.all([listTeams(people), loadPeoplePermissions(people), searchParams]);
      // Archived people are seen only by someone who can restore them, as in the API.
      const filter = peopleFilter(team, teams, permissions.canEdit);
      const archived = filter === ARCHIVED_FILTER;
      const everyone = { search: "", teamId: "", archived: false, page: 1, pageSize: DEFAULT_PAGE_SIZE };
      const [list, all] = await Promise.all([
        listPeople(people, { ...everyone, teamId: archived ? "" : filter, archived }),
        filter ? listPeople(people, { ...everyone, pageSize: 1 }) : null,
      ]);
      return <PeopleScreen workspaceSlug={workspaceSlug} initial={{ ...list, ...permissions }} initialFilter={filter} total={(all ?? list).total} teams={teams} />;
    }
    case "teams": {
      const people = await requireMayapPeopleView(workspaceSlug).catch(() => null);
      if (!people) notFound();
      return <TeamsScreen workspaceSlug={workspaceSlug} initial={await listTeams(people)} canEdit={(await loadPeoplePermissions(people)).canEdit} />;
    }
    case "settings": {
      const [workspace, members, invites] = await Promise.all([prisma.workspace.findUnique({ where: { id: context.workspaceId }, select: { name: true } }), listMembers(context), listInvites(context)]);
      return <SettingsScreen workspaceSlug={workspaceSlug} workspaceName={workspace?.name ?? ""} members={members} invites={invites} role={context.role} />;
    }
    default:
      notFound();
  }
}
