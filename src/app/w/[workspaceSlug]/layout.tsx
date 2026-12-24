import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/security-context";
import { canViewPeople } from "@/features/mayap/people/people-access";
import AppShell from "@/features/mayap/app/app-shell";

// Mayap UI check: every workspace page sits in the new frame. The old modules are hidden, not deleted.
export default async function WorkspaceSlugLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}>) {
  const { workspaceSlug } = await params;
  const context = await requireWorkspaceContext(workspaceSlug).catch(() => null);
  if (!context) notFound();
  const [workspace, user, seesPeople] = await Promise.all([
    prisma.workspace.findUnique({ where: { id: context.workspaceId }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: context.userId }, select: { email: true, displayName: true } }),
    canViewPeople(context),
  ]);
  if (!workspace || !user) notFound();
  const account = { name: user.displayName?.trim() || user.email.split("@")[0], email: user.email };

  // A tab that would open "not found" is not shown. The pages still check every time.
  const hidden = [...(seesPeople ? [] : ["people", "teams"]), ...(context.role === "MEMBER" ? ["attendance"] : [])];

  return (
    <AppShell workspaceSlug={workspaceSlug} workspaceName={workspace.name} account={account} hidden={hidden}>
      {children}
    </AppShell>
  );
}
