import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireAuthenticatedUser } from "@/lib/security-context";
import WorkspacesClient from "@/features/mayap/workspaces/workspaces-client";

export const dynamic = "force-dynamic";

type WorkspacesPageProps = {
  searchParams: Promise<{ request?: string; list?: string }>;
};

export default async function WorkspacesPage({ searchParams }: WorkspacesPageProps) {
  const user = await requireAuthenticatedUser();
  const { request, list } = await searchParams;
  const memberships = await prisma.workspaceMembership.findMany({
    where: { userId: user.id, status: "ACTIVE" },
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
  if (workspaces.length === 1 && !wantsRequest && list !== "1") {
    redirect(`/w/${encodeURIComponent(workspaces[0].slug)}/people`);
  }

  return <WorkspacesClient email={user.email} name={user.displayName} workspaces={workspaces} openRequest={wantsRequest} />;
}
