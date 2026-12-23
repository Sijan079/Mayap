import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/security-context";
import PeopleScreen from "@/features/mayap/app/people-screen";
import TeamsScreen from "@/features/mayap/app/teams-screen";
import EventsScreen from "@/features/mayap/events/events-screen";
import AttendanceScreen from "@/features/mayap/events/attendance-screen";
import ReportScreen from "@/features/mayap/events/report-screen";
import SettingsScreen from "@/features/mayap/app/settings-screen";
import { loadPeoplePermissions, requireMayapPeopleView } from "@/features/mayap/people/people-access";
import { listPeople, listTeams } from "@/features/mayap/people/people-queries";
import { DEFAULT_PAGE_SIZE } from "@/features/mayap/people/people-view";

type PageProps = {
  params: Promise<{ workspaceSlug: string; path?: string[] }>;
};

// People and Teams read the database (read-only for now); Settings still shows sample members. The old modules (Services, Songs,
// Media Tools, Events, Announcements, Site, Captions) are hidden here; their code and data are kept.
export default async function WorkspacePathPage({ params }: PageProps) {
  const { workspaceSlug, path = [] } = await params;
  const route = path.join("/");
  const context = await requireWorkspaceContext(workspaceSlug).catch(() => null);
  if (!context) notFound();

  // Events and Attendance are a UI trial on sample data: they read and write nothing.
  if (path[0] === "events" || route === "attendance") {
    if (path.length > 2 || !(await requireMayapPeopleView(workspaceSlug).catch(() => null))) notFound();
    if (route === "attendance") return <ReportScreen />;
    return path[1] ? <AttendanceScreen workspaceSlug={workspaceSlug} eventId={path[1]} /> : <EventsScreen workspaceSlug={workspaceSlug} />;
  }

  switch (route) {
    case "":
    case "dashboard":
      redirect(`/w/${encodeURIComponent(workspaceSlug)}/people`);
    case "people": {
      const people = await requireMayapPeopleView(workspaceSlug).catch(() => null);
      if (!people) notFound();
      const [list, teams] = await Promise.all([
        listPeople(people, { search: "", teamId: "", archived: false, page: 1, pageSize: DEFAULT_PAGE_SIZE }),
        listTeams(people),
      ]);
      return <PeopleScreen workspaceSlug={workspaceSlug} initial={{ ...list, ...(await loadPeoplePermissions(people)) }} teams={teams.teams} />;
    }
    case "teams": {
      const people = await requireMayapPeopleView(workspaceSlug).catch(() => null);
      if (!people) notFound();
      return <TeamsScreen workspaceSlug={workspaceSlug} initial={await listTeams(people)} canEdit={(await loadPeoplePermissions(people)).canEdit} />;
    }
    case "settings": {
      const workspace = await prisma.workspace.findUnique({ where: { id: context.workspaceId }, select: { name: true } });
      return <SettingsScreen workspaceSlug={workspaceSlug} workspaceName={workspace?.name ?? ""} />;
    }
    default:
      notFound();
  }
}
