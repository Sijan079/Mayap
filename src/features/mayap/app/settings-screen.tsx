"use client";

import { Check, UserPlus } from "lucide-react";
import { HeaderButton } from "@/features/mayap/ui/parts";
import { avatar, card, chipRole, count, field, heading, initials, label, page, title } from "@/features/mayap/ui/styles";
import type { MemberRecord } from "@/features/mayap/members/member-view";
import SettingsFields from "./settings-fields";

// The name and members are real. Renaming the workspace and inviting are not built yet, so their buttons are off.

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;

export default function SettingsScreen({ workspaceSlug, workspaceName, members }: { workspaceSlug: string; workspaceName: string; members: MemberRecord[] }) {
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

      <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className={`${heading} flex items-baseline gap-2`}>Members <span className={count}>{members.length}</span></h2>
          <HeaderButton disabled label="Invite" Icon={UserPlus} />
        </div>
        <ul className="m-0 flex list-none flex-col divide-y divide-my-line p-0">
          {members.map((member) => (
            <li key={member.userId} className="flex min-h-16 items-center gap-3 py-2">
              <span className={`${avatar} h-10 w-10 text-sm`}>{initials(member.name)}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{member.name}</span>
                {member.email ? <span className="truncate text-sm text-my-ink-muted">{member.email}</span> : null}
              </span>
              {member.suspended ? <span className="shrink-0 text-sm text-my-ink-muted">Suspended</span> : null}
              <span className={chipRole[member.role]}>{roleLabel[member.role]}</span>
            </li>
          ))}
        </ul>
      </section>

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
