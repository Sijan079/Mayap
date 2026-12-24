"use client";

import { ArrowLeftRight, CalendarDays, ClipboardCheck, Ellipsis, LogOut, PanelLeftClose, PanelLeftOpen, Settings, UsersRound, UserRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MayapLogo, MayapMark } from "@/features/mayap/ui/logo";
import RememberAccount from "@/features/mayap/auth/remember-account";
import { signOutToLogin } from "@/features/mayap/auth/sign-out";
import AccountMenu, { AccountAvatar, type AccountInfo } from "./account-menu";
import { SavedMessage } from "@/features/mayap/ui/saved";
import { badge, btnSecondary, icon } from "@/features/mayap/ui/styles";

// The Mayap app frame. From 640px: a collapsible left sidebar. Below 640px: a bottom tab bar with
// the three most used tabs plus More, in thumb reach for one-handed use.

const ALL_TABS = [
  { href: "people", label: "People", Icon: UserRound },
  { href: "teams", label: "Teams", Icon: UsersRound },
  { href: "events", label: "Events", Icon: CalendarDays },
  { href: "attendance", label: "Attendance", Icon: ClipboardCheck },
  { href: "settings", label: "Settings", Icon: Settings },
] as const;
const PHONE_TABS = 3;

export default function AppShell({ workspaceSlug, workspaceName, account, hidden, children }: { workspaceSlug: string; workspaceName: string; account: AccountInfo; hidden: string[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const NAV = ALL_TABS.filter((item) => !hidden.includes(item.href));
  const [collapsed, setCollapsed] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const base = `/w/${encodeURIComponent(workspaceSlug)}`;
  const isCurrent = (href: string) => pathname === `${base}/${href}` || pathname.startsWith(`${base}/${href}/`);
  const moreCurrent = NAV.slice(PHONE_TABS).some((item) => isCurrent(item.href));

  return (
    <div className="mayap min-h-dvh sm:flex">
      <RememberAccount />
      <SavedMessage />
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col gap-2 border-r border-my-line bg-my-ground p-3 sm:flex ${collapsed ? "w-[76px]" : "w-[248px]"}`}
        aria-label="Main navigation"
      >
        <div className={`flex min-h-14 items-center ${collapsed ? "justify-center" : "px-2"}`}>
          {collapsed ? <MayapMark size={32} /> : <MayapLogo size={30} />}
        </div>
        <Link
          href="/workspaces"
          title={collapsed ? workspaceName : undefined}
          className={`flex min-h-12 items-center gap-3 rounded-[10px] border border-my-line bg-my-card px-3 text-my-ink no-underline hover:bg-my-sand ${collapsed ? "justify-center px-0" : ""}`}
        >
          <span className={`${badge} h-7 w-7 text-sm`}>
            {workspaceName.trim()[0]?.toUpperCase() ?? "?"}
          </span>
          {collapsed ? null : <span className="min-w-0 flex-1 truncate font-semibold">{workspaceName}</span>}
          {collapsed ? null : <ArrowLeftRight className="h-4 w-4 text-my-ink-muted" strokeWidth={1.75} aria-hidden="true" />}
        </Link>
        <nav className="mt-2 flex flex-col gap-1">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={`${base}/${href}`}
              aria-current={isCurrent(href) ? "page" : undefined}
              title={collapsed ? label : undefined}
              aria-label={collapsed ? label : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-[10px] px-3 font-semibold no-underline ${collapsed ? "justify-center px-0" : ""} ${isCurrent(href) ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {collapsed ? null : label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex min-h-12 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink-mid hover:bg-my-sand ${collapsed ? "justify-center px-0" : ""}`}
          >
            {collapsed ? <PanelLeftOpen className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> : <PanelLeftClose className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />}
            {collapsed ? null : "Collapse"}
          </button>
          <AccountMenu account={account} collapsed={collapsed} />
        </div>
      </aside>

      <div className="mayap-tabbar-space min-w-0 flex-1">{children}</div>

      <nav
        aria-label="Main navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col border-t border-my-line bg-my-card pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {NAV.slice(0, PHONE_TABS).map(({ href, label, Icon }) => (
          <Link
            key={href}
            href={`${base}/${href}`}
            aria-current={isCurrent(href) ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-semibold no-underline ${isCurrent(href) ? "text-my-brand" : "text-my-ink-mid"}`}
          >
            <span className={`inline-flex h-8 w-14 items-center justify-center rounded-full ${isCurrent(href) ? "bg-my-brand-tint" : ""}`}>
              <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            {label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => setMoreOpen(true)}
          className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-semibold ${moreCurrent ? "text-my-brand" : "text-my-ink-mid"}`}
        >
          <span className={`inline-flex h-8 w-14 items-center justify-center rounded-full ${moreCurrent ? "bg-my-brand-tint" : ""}`}>
            <Ellipsis className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          More
        </button>
      </nav>

      {moreOpen ? (
        <div className="fixed inset-0 z-50 flex items-end bg-my-scrim sm:hidden" onClick={() => setMoreOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More"
            onClick={(event) => event.stopPropagation()}
            className="flex w-full flex-col gap-1 rounded-t-[28px] bg-my-card px-4 pb-[calc(16px+env(safe-area-inset-bottom))] pt-3 shadow-my-sheet"
          >
            <span className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-my-line" aria-hidden="true" />
            <div className="flex items-center gap-3 px-3 py-2">
              <AccountAvatar account={account} size={44} />
              <span className="flex min-w-0 flex-col">
                <span className="truncate font-semibold text-my-ink">{account.name}</span>
                <span className="truncate text-sm text-my-ink-muted">{account.email}</span>
              </span>
            </div>
            <span className="my-1 h-px bg-my-line" aria-hidden="true" />
            {NAV.slice(PHONE_TABS).map(({ href, label, Icon }) => (
              <Link key={href} href={`${base}/${href}`} onClick={() => setMoreOpen(false)} aria-current={isCurrent(href) ? "page" : undefined} className="flex min-h-14 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink no-underline hover:bg-my-sand">
                <Icon className="h-5 w-5 text-my-ink-mid" strokeWidth={1.75} aria-hidden="true" /> {label}
              </Link>
            ))}
            <Link href="/workspaces" className="flex min-h-14 items-center gap-3 rounded-[10px] px-3 font-semibold text-my-ink no-underline hover:bg-my-sand">
              <ArrowLeftRight className="h-5 w-5 text-my-ink-mid" strokeWidth={1.75} aria-hidden="true" /> Switch workspace
            </Link>
            <button type="button" onClick={() => void signOutToLogin()} className="flex min-h-14 items-center gap-3 rounded-[10px] px-3 text-left font-semibold text-my-danger hover:bg-my-sand">
              <LogOut className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /> Sign out
            </button>
            <button type="button" onClick={() => setMoreOpen(false)} className={`${btnSecondary} mt-2`}>
              <X className={icon} strokeWidth={1.75} aria-hidden="true" /> Close
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
