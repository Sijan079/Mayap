import { redirect } from "next/navigation";
import { invitesFor, joinedThrough } from "@/features/mayap/members/invite-queries";
import prisma from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/security-context";
import WorkspacesClient from "@/features/mayap/workspaces/workspaces-client";

export const dynamic = "force-dynamic";

type WorkspacesPageProps = {
  searchParams: Promise<{ request?: string; invite?: string | string[] }>;
};

export default async function WorkspacesPage({ searchParams }: WorkspacesPageProps) {
  const user = await requireAuthenticatedUser();
  const { request, invite } = await searchParams;
  const invites = await invitesFor(user);
  const wantsInvite = typeof invite === "string" && !invites.some((item) => item.id === invite);
  const joined = wantsInvite ? await joinedThrough(user, invite) : null;
  if (joined) redirect(`/w/${encodeURIComponent(joined)}`);
  const memberships = await prisma.workspaceMembership.findMany({
    where: { userId: user.id, status: "ACTIVE", workspace: { deactivatedAt: null } },
    orderBy: { workspace: { name: "asc" } },
    select: {
      role: true,
      workspace: {
        select: {
          slug: true,
          name: true,
          _count: { select: { people: { where: { status: { not: "ARCHIVED" } } } } },
        },
      },
    },
  });

  const workspaces = memberships.map(({ role, workspace }) => ({
    slug: workspace.slug,
    name: workspace.name,
    role,
    people: workspace._count.people,
  }));

  const wantsRequest = request === "1";

  return <WorkspacesClient email={user.email} name={user.displayName} workspaces={workspaces} invites={invites} deadInvite={wantsInvite ? invite : null} openRequest={wantsRequest} isPlatformAdmin={user.isPlatformAdmin} />;
}
