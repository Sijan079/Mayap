import { notFound } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import AdminRequestsScreen from "@/features/mayap/admin/admin-requests-screen";
import { listWorkspaceRequests } from "@/features/mayap/admin/request-queries";

export const dynamic = "force-dynamic";

// Anyone who is not a platform admin gets a plain "not found", so the page does not advertise itself.
export default async function AdminPage() {
  const admin = await requirePlatformAdmin().catch(() => null);
  if (!admin) notFound();
  return <AdminRequestsScreen initial={await listWorkspaceRequests("PENDING")} account={{ name: admin.displayName ?? "", email: admin.email }} />;
}
