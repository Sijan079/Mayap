"use client";

import { ChevronsUpDown, LayoutGrid, LogOut, Shield } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { signOutToLogin } from "@/features/mayap/auth/sign-out";
import { LAST_ACCOUNT_KEY, parseLastAccount } from "@/features/mayap/auth/last-account";
import { avatar, initials } from "@/features/mayap/ui/styles";

export type AccountInfo = { name: string; email: string };

export function useAccountPicture(email: string) {
  const [picture, setPicture] = useState<string | null>(null);
  useEffect(() => {
    // The Google picture is kept in this browser only, so it is read after the page loads.
    const remembered = parseLastAccount(window.localStorage.getItem(LAST_ACCOUNT_KEY));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading browser-only storage once on load
    setPicture(remembered && remembered.email === email ? remembered.avatarUrl : null);
  }, [email]);
  return picture;
}

export function AccountAvatar({ account, size = 36 }: { account: AccountInfo; size?: number }) {
  const picture = useAccountPicture(account.email);
  const style = { width: size, height: size };
  return picture ? (
    // eslint-disable-next-line @next/next/no-img-element -- Google profile pictures, allowed by the CSP
    <img src={picture} alt="" width={size} height={size} referrerPolicy="no-referrer" style={style} className="shrink-0 rounded-full" />
  ) : (
    <span style={style} className={`${avatar} text-sm`}>{initials(account.name || account.email)}</span>
  );
}

// The account row at the bottom of the sidebar. Sign out lives in its pop-up, not in the sidebar.
export default function AccountMenu({ account, collapsed }: { account: AccountInfo; collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setOpen(false);
        return;
      }
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      {open ? (
        <div
          role="menu"
          aria-label="Account"
          className={`absolute bottom-full z-50 mb-2 flex w-[260px] flex-col gap-1 rounded-[14px] border border-my-line bg-my-card p-2 shadow-my-popover ${collapsed ? "left-0" : "inset-x-0 w-auto"}`}
        >
          <div className="flex items-center gap-3 px-2 py-2">
            <AccountAvatar account={account} size={40} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-semibold text-my-ink">{account.name}</span>
              <span className="truncate text-sm text-my-ink-muted">{account.email}</span>
            </span>
          </div>
          <span className="my-1 h-px bg-my-line" aria-hidden="true" />
          <button type="button" role="menuitem" onClick={() => void signOutToLogin()} className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-left font-semibold text-my-danger hover:bg-my-sand">
            <LogOut className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Sign out
          </button>
        </div>
      ) : null}
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={collapsed ? `Account: ${account.name}` : undefined}
        title={collapsed ? account.name : undefined}
        onClick={() => setOpen((value) => !value)}
        className={`flex min-h-14 w-full items-center gap-3 rounded-[10px] px-2 text-left text-my-ink hover:bg-my-sand ${collapsed ? "justify-center px-0" : ""}`}
      >
        <AccountAvatar account={account} />
        {collapsed ? null : (
          <>
            <span className="min-w-0 flex-1 truncate font-semibold">{account.name}</span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />
          </>
        )}
      </button>
    </div>
  );
}

// The account button in a page header: only the avatar, a pop-up opens below it.
export function HeaderAccountMenu({ account, isPlatformAdmin, showWorkspaces = false }: { account: AccountInfo; isPlatformAdmin: boolean; showWorkspaces?: boolean }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === "Escape") setOpen(false);
        return;
      }
      if (root.current && !root.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${account.name || account.email}`}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-my-sand"
      >
        <AccountAvatar account={account} />
      </button>
      {open ? (
        <div role="menu" aria-label="Account" className="absolute right-0 top-full z-50 mt-2 flex w-[260px] flex-col gap-1 rounded-[14px] border border-my-line bg-my-card p-2 shadow-my-popover">
          <div className="flex min-w-0 flex-col px-3 py-2">
            <span className="truncate font-semibold text-my-ink">{account.name || account.email}</span>
            {account.name ? <span className="truncate text-sm text-my-ink-muted">{account.email}</span> : null}
          </div>
          <span className="my-1 h-px bg-my-line" aria-hidden="true" />
          {showWorkspaces ? (
            <Link href="/workspaces" role="menuitem" className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink no-underline hover:bg-my-sand">
              <LayoutGrid className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> My workspaces
            </Link>
          ) : null}
          {isPlatformAdmin && !showWorkspaces ? (
            <Link href="/admin" role="menuitem" className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink no-underline hover:bg-my-sand">
              <Shield className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Admin panel
            </Link>
          ) : null}
          <button type="button" role="menuitem" onClick={() => void signOutToLogin()} className="flex min-h-12 items-center gap-3 rounded-[10px] px-3 text-left font-semibold text-my-danger hover:bg-my-sand">
            <LogOut className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
