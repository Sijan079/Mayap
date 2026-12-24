"use client";

import { Check } from "lucide-react";
import { HeaderButton } from "@/features/mayap/ui/parts";
import { card, field, heading, label, page, title } from "@/features/mayap/ui/styles";
import type { InviteRecord } from "@/features/mayap/members/invite-rules";
import type { MemberRecord } from "@/features/mayap/members/member-view";
import type { WorkspaceRole } from "@/lib/workspace-auth";
import SettingsFields from "./settings-fields";
import SettingsMembers from "./settings-members";

// Renaming the workspace is not built yet, so its button is off.

export default function SettingsScreen({ workspaceSlug, workspaceName, members, invites, role }: { workspaceSlug: string; workspaceName: string; members: MemberRecord[]; invites: InviteRecord[]; role: WorkspaceRole }) {
  return (
    <main className={page}>
      <h1 className={title}>Settings</h1>

      <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
        <h2 className={heading}>Workspace</h2>
        <div className="flex items-end gap-3">
          <label className={`${label} flex-1`}>Workspace name<input type="text" defaultValue={workspaceName} className={field} /></label>
          <HeaderButton primary disabled label="Save" Icon={Check} />
        </div>
      </section>

      <SettingsMembers workspaceSlug={workspaceSlug} members={members} invites={invites} role={role} />

      <SettingsFields workspaceSlug={workspaceSlug} />

      <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
        <h2 className={heading}>Appearance</h2>
        <div className="flex min-h-12 items-center justify-between gap-3">
          <span className="font-semibold">Language</span>
          <span className="text-my-ink-mid">English</span>
        </div>
        <div className="flex min-h-12 items-center justify-between gap-3">
          <span className="font-semibold">Dark mode</span>
          <span className="text-my-ink-mid">Follows your device</span>
        </div>
      </section>
    </main>
  );
}
