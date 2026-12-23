"use client";

import { ChevronRight, Loader2, LogOut, Plus, Send, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MayapLogo } from "@/features/mayap/ui/logo";
import { avatar, btnGhost, btnPrimary, btnSecondary, card, chipRole, field, initials } from "@/features/mayap/ui/styles";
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
      <header className="border-b border-my-line bg-my-ground">
        <div className="mx-auto flex min-h-16 max-w-[880px] items-center justify-between gap-3 px-4 sm:px-6">
          <MayapLogo size={32} />
          <span className="flex min-w-0 items-center gap-2">
            <span className={`${avatar} h-9 w-9 text-sm`}>{initials(name ?? email)}</span>
            {isPlatformAdmin ? <Link href="/admin" className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-my-brand no-underline">Admin</Link> : null}
            <span className="hidden truncate text-sm text-my-ink-mid sm:inline">{email}</span>
            <button type="button" onClick={() => void signOutToLogin()} className={`${btnGhost} min-h-11 px-3`} aria-label="Sign out">
              <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </span>
        </div>
      </header>

      <main className="mx-auto flex max-w-[880px] flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="m-0 text-[28px] font-bold leading-[34px]">Workspaces</h1>
          <button type="button" onClick={() => setRequestOpen(true)} className={btnPrimary} aria-label="Request a workspace">
            <Plus className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            <span className="hidden sm:inline">Request a workspace</span>
          </button>
        </div>

        {workspaces.length === 0 ? (
          <p className={`${card} m-0 p-6 text-my-ink-mid`}>No workspaces yet.</p>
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
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-my-marigold font-my-display text-xl font-bold text-my-on-marigold">
                  {workspace.name.trim()[0]?.toUpperCase() ?? "?"}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[17px] font-semibold">{workspace.name}</span>
                  <span className="flex items-center gap-2 text-sm text-my-ink-muted">
                    <span className={chipRole[workspace.role]}>{roleLabel[workspace.role]}</span>
                    {workspace.people} people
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

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-title"
        onClick={(event) => event.stopPropagation()}
        className="flex w-full max-w-[480px] flex-col gap-6 rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:shadow-my-popover"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id="request-title" className="m-0 text-[22px] font-bold leading-7">Request a workspace</h2>
          <button type="button" onClick={onClose} aria-label="Close" className={`${btnGhost} min-h-11 px-2.5`}>
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        {state === "sent" ? (
          <>
            <p role="status" className="m-0 text-[17px]">Request sent. An admin will approve it.</p>
            <div className="flex justify-end">
              <button type="button" onClick={onClose} className={btnPrimary}>Done</button>
            </div>
          </>
        ) : (
          <form onSubmit={send} className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-2 font-semibold">
                Workspace name
                <input type="text" required minLength={2} maxLength={80} value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} className={`${field} font-normal`} placeholder="Youth Fellowship" />
              </label>
              <label className="flex flex-col gap-2 font-semibold">
                Church
                <input type="text" required minLength={2} maxLength={120} value={churchName} onChange={(event) => setChurchName(event.target.value)} className={`${field} font-normal`} placeholder="Church name" />
              </label>
              <label className="flex flex-col gap-2 font-semibold">
                <span>What is it for? <span className="font-normal text-my-ink-muted">(optional)</span></span>
                <textarea rows={2} maxLength={500} value={purpose} onChange={(event) => setPurpose(event.target.value)} className={`${field} py-3 font-normal`} />
              </label>
            </div>
            <div className="flex flex-col gap-3">
              {error ? <span role="alert" className="text-sm font-semibold text-my-danger">{error}</span> : <span className="text-sm text-my-ink-muted">An admin approves new workspaces.</span>}
              <div className="flex justify-between gap-3">
                <button type="button" onClick={onClose} className={btnSecondary}>
                  <X className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  Cancel
                </button>
                <button type="submit" disabled={state === "sending"} className={btnPrimary}>
                  {state === "sending" ? <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" /> : <Send className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />}
                  Send request
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
