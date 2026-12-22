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
  const workspace = await prisma.workspace.findUnique({ where: { id: context.workspaceId }, select: { name: true } });
  if (!workspace) notFound();

  return (
    <AppShell workspaceSlug={workspaceSlug} workspaceName={workspace.name}>
      {children}
    </AppShell>
  );
}
