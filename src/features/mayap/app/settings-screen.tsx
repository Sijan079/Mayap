import { Check, UserPlus } from "lucide-react";
import { avatar, btnPrimary, btnSecondary, card, chipRole, field, initials } from "@/features/mayap/ui/styles";
import { sampleMembers } from "./sample-data";
import SettingsFields from "./settings-fields";

// UI only: the workspace name is real, members are sample data. Nothing saves yet.

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;

export default function SettingsScreen({ workspaceSlug, workspaceName }: { workspaceSlug: string; workspaceName: string }) {
  return (
    <main className="mx-auto flex max-w-[880px] flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
      <h1 className="m-0 text-[28px] font-bold leading-[34px]">Settings</h1>

      <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
        <h2 className="m-0 text-[22px] font-bold leading-7">Workspace</h2>
        <label className="flex flex-col gap-2 font-semibold">
          Workspace name
          <input type="text" defaultValue={workspaceName} className={`${field} font-normal`} />
        </label>
        <button type="button" disabled aria-label="Save" className={`${btnPrimary} self-end max-sm:w-12 max-sm:px-0`}>
          <Check className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" /><span className="max-sm:hidden">Save</span>
        </button>
      </section>

      <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 flex items-baseline gap-2 text-[22px] font-bold leading-7">
            Members <span className="font-my-sans text-base font-semibold text-my-ink-muted">{sampleMembers.length}</span>
          </h2>
          <button type="button" disabled className={btnSecondary} aria-label="Invite">
            <UserPlus className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
            <span className="hidden sm:inline">Invite</span>
          </button>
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
        <h2 className="m-0 text-[22px] font-bold leading-7">Appearance</h2>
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
