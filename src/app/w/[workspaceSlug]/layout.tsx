import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { requireWorkspaceContext } from "@/lib/security-context";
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
  const [workspace, user] = await Promise.all([
    prisma.workspace.findUnique({ where: { id: context.workspaceId }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: context.userId }, select: { email: true, displayName: true } }),
  ]);
  if (!workspace || !user) notFound();
  const account = { name: user.displayName?.trim() || user.email.split("@")[0], email: user.email };

  return (
    <AppShell workspaceSlug={workspaceSlug} workspaceName={workspace.name} account={account}>
      {children}
    </AppShell>
  );
}
