"use client";

import { Check, Copy, Link2, Mail, RotateCcw, Send, Trash2, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { INVITE_DAYS, type InviteRecord } from "@/features/mayap/members/invite-rules";
import type { MemberRecord } from "@/features/mayap/members/member-view";
import { ConfirmDialog, Dialog, HeaderButton, Problem, RowMenu, SubmitButton } from "@/features/mayap/ui/parts";
import { jsonBody, request } from "@/features/mayap/ui/request";
import { showSaved } from "@/features/mayap/ui/saved";
import { usePending } from "@/features/mayap/ui/use-pending";
import { avatar, card, chipRole, count, field, heading, initials, label } from "@/features/mayap/ui/styles";
import type { WorkspaceRole } from "@/lib/workspace-auth";

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;
// emailed is left out when the link is only shown again.
type SentInvite = { id: string; email: string; emailed?: boolean };

// Who is in the workspace, and who is invited. Owners and Admins invite; the routes check that again.
export default function SettingsMembers({ workspaceSlug, members, invites, role }: { workspaceSlug: string; members: MemberRecord[]; invites: InviteRecord[]; role: WorkspaceRole }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [link, setLink] = useState<SentInvite | null>(null);
  const [removing, setRemoving] = useState<InviteRecord | null>(null);
  // Taken off the list at once; the fresh list from the server follows.
  const [gone, setGone] = useState<string[]>([]);
  const [problem, setProblem] = useState("");
  const { run, pending } = usePending();
  const url = `/api/workspaces/${encodeURIComponent(workspaceSlug)}/members/invitations`;

  async function invite(email: string, inviteRole: WorkspaceRole) {
    const response = await request("send the invite", url, jsonBody("POST", { email, role: inviteRole }));
    const { id, emailed } = (await response.json()) as { id: string; emailed: boolean };
    setProblem("");
    setAdding(false);
    setLink({ id, email, emailed });
    router.refresh();
  }
  const again = (item: InviteRecord) => run(item.id, () => invite(item.email, item.role).catch((failure: Error) => setProblem(failure.message)));
  async function remove(item: InviteRecord) {
    setProblem("");
    await request("remove the invite", `${url}/${encodeURIComponent(item.id)}`, { method: "DELETE" });
    setGone((ids) => [...ids, item.id]);
    setRemoving(null);
    showSaved("Removed");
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
                busy={pending(item.id)}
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
        <ConfirmDialog danger heading="Remove this invite?" label="Remove" Icon={Trash2} onConfirm={() => remove(removing)} onClose={() => setRemoving(null)}>
          <p className="m-0 break-words text-my-ink-mid">The link for {removing.email} will stop working.</p>
        </ConfirmDialog>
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
    <Dialog heading="Invite" busy={busy} dirty={Boolean(email) || role !== "MEMBER"} onClose={onClose} onSubmit={() => void send()} submit={<SubmitButton label="Send invite" Icon={Send} busy={busy} disabled={!email.trim()} />}>
      <label className={label}>Email<input type="email" required maxLength={254} autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className={field} placeholder="name@example.com" /></label>
      {mayAddAdmin ? (
        <label className={label}>Role<select value={role} onChange={(event) => setRole(event.target.value as WorkspaceRole)} className={field}><option value="MEMBER">Member</option><option value="ADMIN">Admin</option></select></label>
      ) : null}
      <Problem text={error} />
    </Dialog>
  );
}

// The same link the email holds, to send in any chat. The text can also be selected by hand.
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
    <Dialog heading={invite.emailed ? "Invite sent" : "Invite link"} close="Close" onClose={onClose} onSubmit={() => void copy()} submit={<SubmitButton label={copied ? "Copied" : "Copy link"} Icon={copied ? Check : Copy} />}>
      {invite.emailed === false ? <Problem text="The email was not sent. Send them this link yourself." /> : null}
      {invite.emailed ? (
        <p className="m-0 break-words text-my-ink-mid">Emailed to <strong className="text-my-ink">{invite.email}</strong>. If it does not arrive, send them this link.</p>
      ) : (
        <p className="m-0 break-words text-my-ink-mid">For <strong className="text-my-ink">{invite.email}</strong>. It only works with that email. Join within {INVITE_DAYS} days. Access doesn&apos;t expire.</p>
      )}
      <p className="m-0 select-all break-all rounded-[10px] bg-my-sand px-4 py-3 text-sm">{link}</p>
      <Problem text={error} />
    </Dialog>
  );
}
