"use client";

import { Check, Copy, Link2, Mail, RotateCcw, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { InviteRecord } from "@/features/mayap/members/invite-rules";
import type { MemberRecord } from "@/features/mayap/members/member-view";
import { Dialog, HeaderButton, Problem, RowMenu, SubmitButton } from "@/features/mayap/ui/parts";
import { jsonBody, request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { avatar, card, chipRole, count, field, heading, initials, label } from "@/features/mayap/ui/styles";
import type { WorkspaceRole } from "@/lib/workspace-auth";

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;
type SentInvite = { id: string; email: string };

// Who is in the workspace, and who is invited. Owners and Admins invite; the routes check that again.
export default function SettingsMembers({ workspaceSlug, members, invites, role }: { workspaceSlug: string; members: MemberRecord[]; invites: InviteRecord[]; role: WorkspaceRole }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [link, setLink] = useState<SentInvite | null>(null);
  const [removing, setRemoving] = useState<InviteRecord | null>(null);
  // Taken off the list at once; the fresh list from the server follows.
  const [gone, setGone] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  const url = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/members/invitations`;

  async function invite(email: string, inviteRole: WorkspaceRole) {
    const response = await request("create the invite", url, jsonBody("POST", { email, role: inviteRole }));
    const { id } = (await response.json()) as { id: string };
    setProblem("");
    setAdding(false);
    setLink({ id, email });
    router.refresh();
  }
  async function again(item: InviteRecord) {
    try {
      await invite(item.email, item.role);
    } catch (failure) {
      setProblem((failure as Error).message);
    }
  }
  async function remove(item: InviteRecord) {
    setRemoving(null);
    setProblem("");
    try {
      await request("remove the invite", `${url}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      showSaved("Removed");
      setGone((ids) => [...ids, item.id]);
    } catch (failure) {
      setProblem((failure as Error).message);
    }
    router.refresh();
  }

  return (
    <section className={`${card} flex flex-col gap-4 p-4 sm:p-6`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={`${heading} flex items-baseline gap-2`}>Members <span className={count}>{members.length}</span></h2>
        {role === "MEMBER" ? null : <HeaderButton label="Invite" Icon={UserPlus} onClick={() => setAdding(true)} />}
      </div>
      <Problem text={problem} />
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
        {invites.filter((item) => !gone.includes(item.id)).map((item) => (
          <li key={item.id} className="flex min-h-16 items-center gap-3 py-2">
            <span className={`${avatar} h-10 w-10`}><Mail className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="font-semibold [overflow-wrap:anywhere]">{item.email}</span>
              <span className={`text-sm ${item.expired ? "text-my-danger" : "text-my-ink-muted"}`}>{item.expired ? "Invite expired" : "Invited"}</span>
            </span>
            <span className={chipRole[item.role]}>{roleLabel[item.role]}</span>
            {item.role === "ADMIN" && role !== "OWNER" ? null : (
              <RowMenu
                name={item.email}
                actions={[
                  item.expired ? { label: "Invite again", Icon: RotateCcw, run: () => void again(item) } : { label: "Show link", Icon: Link2, run: () => setLink(item) },
                  { label: "Remove", Icon: Trash2, danger: true, run: () => setRemoving(item) },
                ]}
              />
            )}
          </li>
        ))}
      </ul>

      {adding ? <InviteDialog mayAddAdmin={role === "OWNER"} onClose={() => setAdding(false)} onInvite={invite} /> : null}
      {link ? <LinkDialog invite={link} onClose={() => setLink(null)} /> : null}
      {removing ? (
        <Dialog heading="Remove this invite?" onClose={() => setRemoving(null)} onSubmit={() => void remove(removing)} submit={<SubmitButton danger label="Remove" Icon={Trash2} />}>
          <p className="m-0 break-words text-my-ink-mid">The link for {removing.email} will stop working.</p>
        </Dialog>
      ) : null}
    </section>
  );
}

function InviteDialog({ mayAddAdmin, onClose, onInvite }: { mayAddAdmin: boolean; onClose: () => void; onInvite: (email: string, role: WorkspaceRole) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("MEMBER");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function send() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await onInvite(email.trim().toLowerCase(), role);
    } catch (failure) {
      setError((failure as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog heading="Invite" busy={busy} dirty={Boolean(email) || role !== "MEMBER"} onClose={onClose} onSubmit={() => void send()} submit={<SubmitButton label="Get link" Icon={Link2} busy={busy} disabled={!email.trim()} />}>
      <label className={label}>Email<input type="email" required maxLength={254} autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className={field} placeholder="name@example.com" /></label>
      {mayAddAdmin ? (
        <label className={label}>Role<select value={role} onChange={(event) => setRole(event.target.value as WorkspaceRole)} className={field}><option value="MEMBER">Member</option><option value="ADMIN">Admin</option></select></label>
      ) : null}
      <Problem text={error} />
    </Dialog>
  );
}

// The app sends no email, so the link is copied and sent in any chat. The text can also be selected by hand.
function LinkDialog({ invite, onClose }: { invite: SentInvite; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const link = `${window.location.origin}/workspaces?invite=${invite.id}`;
  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setError("");
    } catch {
      setError("The link was not copied. Press and hold it to copy it yourself.");
    }
  }
  return (
    <Dialog heading="Invite link" close="Close" onClose={onClose} onSubmit={() => void copy()} submit={<SubmitButton label={copied ? "Copied" : "Copy link"} Icon={copied ? Check : Copy} />}>
      <p className="m-0 break-words text-my-ink-mid">Send this to <strong className="text-my-ink">{invite.email}</strong>. It works for 7 days, only with that email.</p>
      <p className="m-0 select-all break-all rounded-[10px] bg-my-sand px-4 py-3 text-sm">{link}</p>
      <Problem text={error} />
    </Dialog>
  );
}
