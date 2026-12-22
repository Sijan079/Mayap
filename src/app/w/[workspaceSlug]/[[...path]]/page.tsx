import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/security-context";
import PeopleScreen from "@/features/mayap/app/people-screen";
import TeamsScreen from "@/features/mayap/app/teams-screen";
import SettingsScreen from "@/features/mayap/app/settings-screen";

type PageProps = {
  params: Promise<{ workspaceSlug: string; path?: string[] }>;
};

// Mayap UI check: People, Teams and Settings with sample data. The old modules (Services, Songs,
// Media Tools, Events, Announcements, Site, Captions) are hidden here; their code and data are kept.
export default async function WorkspacePathPage({ params }: PageProps) {
  const { workspaceSlug, path = [] } = await params;
  const route = path.join("/");
  const context = await requireWorkspaceContext(workspaceSlug).catch(() => null);
  if (!context) notFound();

  switch (route) {
    case "":
    case "dashboard":
      redirect(`/w/${encodeURIComponent(workspaceSlug)}/people`);
    case "people":
      return <PeopleScreen />;
    case "teams":
      return <TeamsScreen />;
    case "settings": {
      const workspace = await prisma.workspace.findUnique({ where: { id: context.workspaceId }, select: { name: true } });
      return <SettingsScreen workspaceName={workspace?.name ?? ""} />;
    }
    default:
      notFound();
  }
}
