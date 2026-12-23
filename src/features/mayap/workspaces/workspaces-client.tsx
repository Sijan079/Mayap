"use client";

import { ChevronRight, Loader2, Plus, Send } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Dialog, HeaderButton, Problem, SubmitButton } from "@/features/mayap/ui/parts";
import TopBar from "@/features/mayap/ui/top-bar";
import { badge, card, chipRole, field, label, page, people, title } from "@/features/mayap/ui/styles";
import { HeaderAccountMenu } from "@/features/mayap/app/account-menu";
import RememberAccount from "@/features/mayap/auth/remember-account";
import { signOutToLogin } from "@/features/mayap/auth/sign-out";

type Workspace = { slug: string; name: string; role: "OWNER" | "ADMIN" | "MEMBER"; people: number };

const roleLabel = { OWNER: "Owner", ADMIN: "Admin", MEMBER: "Member" } as const;

export default function WorkspacesClient({
  email,
  name,
  workspaces,
  openRequest,
  isPlatformAdmin,
}: {
  email: string;
  name: string | null;
  workspaces: Workspace[];
  openRequest: boolean;
  isPlatformAdmin: boolean;
}) {
  const [requestOpen, setRequestOpen] = useState(openRequest);
  const [opening, setOpening] = useState<string | null>(null);

  // Coming back with the Back button restores this page as it was: clear the "Opening" state.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setOpening(null);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <div className="mayap min-h-dvh">
      <RememberAccount />
      <TopBar><HeaderAccountMenu account={{ name: name ?? "", email }} isPlatformAdmin={isPlatformAdmin} /></TopBar>

      <main className={page}>
        <div className="flex items-center justify-between gap-3">
          <h1 className={title}>Workspaces</h1>
          <HeaderButton primary label="Request a workspace" Icon={Plus} onClick={() => setRequestOpen(true)} />
        </div>

        {workspaces.length === 0 ? (
          <p className={`${card} m-0 px-4 py-6 text-my-ink-muted`}>No workspaces.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {workspaces.map((workspace) => (
              <Link
                key={workspace.slug}
                href={`/w/${encodeURIComponent(workspace.slug)}/people`}
                aria-busy={opening === workspace.slug}
                onClick={(event) => {
                  // Entering a workspace takes a moment: show it, and ignore a second press.
                  if (opening) event.preventDefault();
                  else setOpening(workspace.slug);
                }}
                className={`${card} flex min-h-[76px] items-center gap-4 px-4 py-3 text-my-ink no-underline hover:bg-my-sand ${opening && opening !== workspace.slug ? "opacity-50" : ""}`}
              >
                <span className={`${badge} h-12 w-12 text-xl`}>
                  {workspace.name.trim()[0]?.toUpperCase() ?? "?"}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-semibold">{workspace.name}</span>
                  <span className="flex items-center gap-2 text-sm text-my-ink-muted">
                    <span className={chipRole[workspace.role]}>{roleLabel[workspace.role]}</span>
                    {people(workspace.people)}
                  </span>
                </span>
                {opening === workspace.slug ? (
                  <span className="flex items-center gap-2 text-sm font-semibold text-my-ink-mid">
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Opening
                  </span>
                ) : (
                  <ChevronRight className="h-5 w-5 text-my-ink-mid" aria-hidden="true" />
                )}
              </Link>
            ))}
          </div>
        )}
      </main>

      {requestOpen ? <RequestWorkspaceDialog onClose={() => setRequestOpen(false)} /> : null}
    </div>
  );
}

function RequestWorkspaceDialog({ onClose }: { onClose: () => void }) {
  const [workspaceName, setWorkspaceName] = useState("");
  const [churchName, setChurchName] = useState("");
  const [purpose, setPurpose] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send() {
    if (state === "sending") return;
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/workspace-requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ workspaceName, churchName, purpose }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Could not send the request.");
      }
      setState("sent");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not send the request.");
      setState("idle");
    }
  }

  return state === "sent" ? (
    <Dialog heading="Request sent" close="Close" onClose={onClose}>
      <p role="status" className="m-0">An admin will approve it.</p>
    </Dialog>
  ) : (
    <Dialog heading="Request a workspace" busy={state === "sending"} onClose={onClose} onSubmit={() => void send()} submit={<SubmitButton label="Send request" Icon={Send} busy={state === "sending"} />}>
      <label className={label}>Workspace name<input type="text" required minLength={2} maxLength={80} value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} className={field} placeholder="Youth Fellowship" /></label>
      <label className={label}>Church<input type="text" required minLength={2} maxLength={120} value={churchName} onChange={(event) => setChurchName(event.target.value)} className={field} placeholder="Church name" /></label>
      <label className={label}>
        <span>What is it for? <span className="font-normal text-my-ink-muted">(optional)</span></span>
        <textarea rows={2} maxLength={500} value={purpose} onChange={(event) => setPurpose(event.target.value)} className={`${field} py-3`} />
      </label>
      <Problem text={error} />
    </Dialog>
  );
}
