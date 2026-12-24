"use client";

import { LogOut, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { BusyIcon, Problem } from "@/features/mayap/ui/parts";
import { usePending } from "@/features/mayap/ui/use-pending";
import { signOutToLogin } from "./sign-out";

// Signing out takes a moment, so every sign-out button shows it.
export default function SignOutButton({ label = "Sign out", Icon = LogOut, iconClass = "h-5 w-5", next, menu = false, className }: { label?: string; Icon?: LucideIcon; iconClass?: string; next?: string; menu?: boolean; className: string }) {
  const { run, pending } = usePending();
  const busy = pending("out");
  const [failed, setFailed] = useState(false);
  const leave = () => run("out", async () => {
    setFailed(false);
    await signOutToLogin(next).catch(() => setFailed(true));
  });
  return (
    <>
    <Problem text={failed ? "You are still signed in. Check your connection, then try again." : ""} />
    <button type="button" role={menu ? "menuitem" : undefined} disabled={busy} aria-busy={busy} onClick={() => void leave()} className={`${className} disabled:opacity-60`}>
      <BusyIcon busy={busy} Icon={Icon} className={iconClass} />{label}
    </button>
    </>
  );
}
