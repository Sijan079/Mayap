"use client";

import { Check, UserPlus } from "lucide-react";
import { HeaderButton } from "@/features/mayap/ui/parts";
import { avatar, card, chipRole, count, field, heading, initials, label, page, title } from "@/features/mayap/ui/styles";
import { sampleMembers } from "./sample-data";
import SettingsFields from "./settings-fields";

// UI only: the workspace name is real, members are sample data. Nothing saves yet.

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;

export default function SettingsScreen({ workspaceSlug, workspaceName }: { workspaceSlug: string; workspaceName: string }) {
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
          <h2 className={`${heading} flex items-baseline gap-2`}>Members <span className={count}>{sampleMembers.length}</span></h2>
          <HeaderButton disabled label="Invite" Icon={UserPlus} />
        </div>
        <ul className="m-0 flex list-none flex-col divide-y divide-my-line p-0">
          {sampleMembers.map((member) => (
            <li key={member.email} className="flex min-h-16 items-center gap-3 py-2">
              <span className={`${avatar} h-10 w-10 text-sm`}>{initials(member.name)}</span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{member.name}</span>
                <span className="truncate text-sm text-my-ink-muted">{member.email}</span>
              </span>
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
