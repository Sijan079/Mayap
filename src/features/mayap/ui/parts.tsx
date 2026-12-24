"use client";

import { Check, ChevronLeft, ChevronRight, CircleAlert, EllipsisVertical, Loader2, LogOut, Plus, RotateCcw, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { usePending } from "./use-pending";
import { btnDanger, btnGhost, btnPrimary, btnSecondary, heading as headingStyle, icon, menuItem } from "./styles";

// The pieces every Mayap screen shares, so the same job looks and works the same everywhere.

export function Problem({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="m-0 flex items-start gap-2 rounded-[10px] bg-my-danger-wash px-4 py-3 text-left text-my-danger">
      <CircleAlert className={`${icon} mt-[3px] shrink-0`} strokeWidth={1.75} aria-hidden="true" />
      <span className="min-w-0 break-words">{text}</span>
    </p>
  );
}

// The icon of a button, or a spinner of the same size while its work is going on.
export function BusyIcon({ busy, Icon, className = icon, strokeWidth = 1.75 }: { busy: boolean; Icon: LucideIcon; className?: string; strokeWidth?: number }) {
  return busy ? <Loader2 className={`${className} shrink-0 animate-spin`} aria-hidden="true" /> : <Icon className={`${className} shrink-0`} strokeWidth={strokeWidth} aria-hidden="true" />;
}

// The main button of a dialog or form. It shows a spinner while saving.
export function SubmitButton({ label, Icon = Check, busy = false, disabled = false, danger = false, onClick }: { label: string; Icon?: LucideIcon; busy?: boolean; disabled?: boolean; danger?: boolean; onClick?: () => void }) {
  return (
    <button type={onClick ? "button" : "submit"} disabled={busy || disabled} aria-busy={busy} onClick={onClick} className={danger ? btnDanger : btnPrimary}>
      <BusyIcon busy={busy} Icon={Icon} />
      {label}
    </button>
  );
}

type DialogProps = {
  heading: string;
  onClose: () => void;
  onSubmit?: () => void;
  // The main action, furthest right. Escape and the two close buttons leave; a tap outside does not, so typing is never lost by accident.
  submit?: React.ReactNode;
  // An extra action at the far left, such as Back.
  start?: React.ReactNode;
  close?: string | null;
  busy?: boolean;
  // True while the form holds something that is not saved: every way out then asks first.
  dirty?: boolean;
  wide?: boolean;
  children?: React.ReactNode;
};

// The browser's own warning, for closing the tab or reloading with something unsaved.
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    globalThis.addEventListener("beforeunload", warn);
    return () => globalThis.removeEventListener("beforeunload", warn);
  }, [dirty]);
}

// For a form that is a page, not a dialog: a tap on any link to another page of the app asks first.
export function useUnsavedLinks(dirty: boolean, ask: (href: string) => void) {
  const latest = useRef(ask);
  useEffect(() => { latest.current = ask; });
  useEffect(() => {
    if (!dirty) return;
    const hold = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.target === "_blank" || link.origin !== location.origin || link.pathname === location.pathname) return;
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      // The link stays put, but its own tap still runs, so the phone's More menu closes.
      event.preventDefault();
      latest.current(link.pathname + link.search);
    };
    globalThis.addEventListener("click", hold, true);
    return () => globalThis.removeEventListener("click", hold, true);
  }, [dirty]);
}

export function LeaveQuestion({ busy = false, onStay, onLeave }: { busy?: boolean; onStay: () => void; onLeave: () => void }) {
  return (
    <Dialog heading="Leave without saving?" close="Stay" busy={busy} onClose={onStay} onSubmit={onLeave} submit={<SubmitButton danger label="Leave" Icon={LogOut} busy={busy} />}>
      <p className="m-0">Your changes will be lost.</p>
    </Dialog>
  );
}

// "Are you sure?" It stays open while the work is going on and says so when it fails. The screen closes it once its
// list shows the result. onConfirm throws an Error with what to tell the person.
export function ConfirmDialog({ heading, label, Icon, danger, busy = false, onConfirm, onClose, children }: { heading: string; label: string; Icon?: LucideIcon; danger?: boolean; busy?: boolean; onConfirm: () => Promise<void>; onClose: () => void; children?: React.ReactNode }) {
  const { run, pending } = usePending();
  const [problem, setProblem] = useState("");
  const going = busy || pending("confirm");
  const confirm = () => run("confirm", async () => {
    setProblem("");
    try {
      await onConfirm();
    } catch (failure) {
      setProblem((failure as Error).message);
    }
  });
  return (
    <Dialog heading={heading} busy={going} onClose={onClose} onSubmit={() => void confirm()} submit={<SubmitButton label={label} Icon={Icon} danger={danger} busy={going} />}>
      {children}
      <Problem text={problem} />
    </Dialog>
  );
}

// The browser's own dialog keeps the keyboard inside, closes on Escape and gives the focus back.
export function Dialog({ heading, onClose, onSubmit, submit, start, close = "Cancel", busy = false, dirty = false, wide = false, children }: DialogProps) {
  const [asking, setAsking] = useState(false);
  const root = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const pressed = useRef(false);
  const id = useId();

  // Two presses in the same instant are one: the second can land before `busy` is on screen.
  const send = () => {
    if (busy || pressed.current) return;
    pressed.current = true;
    setTimeout(() => { pressed.current = false; }, 0);
    onSubmit?.();
  };
  const open = () => {
    const dialog = root.current;
    if (!dialog) return;
    dialog.showModal();
    // Phones do not start with a field, because the keyboard would cover the sheet.
    const wideScreen = globalThis.matchMedia("(min-width: 640px)").matches;
    const first = wideScreen ? dialog.querySelector<HTMLElement>('input:not([type="checkbox"], [type="radio"], [type="file"]), select, textarea') : null;
    (first ?? cancel.current)?.focus();
  };
  // It must close before it leaves the page, or the browser cannot give the focus back to where it was.
  useLayoutEffect(() => {
    const dialog = root.current;
    open();
    return () => dialog?.close();
  }, []);
  useUnsavedWarning(dirty);
  const leave = () => {
    if (busy) return;
    if (dirty) setAsking(true);
    else onClose();
  };

  return (
    <>
    <dialog
      ref={root}
      aria-labelledby={id}
      onCancel={(event) => {
        // When the browser will close it anyway, onClose below takes over.
        if (event.target !== root.current || !event.cancelable) return;
        event.preventDefault();
        leave();
      }}
      // Escape pressed again without typing closes the browser's dialogs whatever the page says, sometimes the question and
      // the form in one press. So it opens again, and then either leaves the usual way or, if the question was up, stays.
      onClose={(event) => {
        if (event.target !== root.current || root.current.open) return;
        open();
        if (asking) setAsking(false);
        else leave();
      }}
      className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none items-end justify-center overflow-hidden border-0 bg-my-scrim p-0 text-my-ink open:flex sm:items-center sm:p-6"
    >
      <form
        onSubmit={(event) => { event.preventDefault(); event.stopPropagation(); send(); }}
        className={`flex max-h-[92dvh] w-full flex-col gap-6 overflow-y-auto overscroll-contain rounded-t-[28px] bg-my-card px-6 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover ${wide ? "max-w-[640px]" : "max-w-[480px]"}`}
      >
        <div className="flex flex-col gap-3">
          <span className="mx-auto h-1.5 w-10 shrink-0 rounded-full bg-my-line sm:hidden" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <h2 id={id} className={`${headingStyle} min-w-0 break-words`}>{heading}</h2>
            <button type="button" disabled={busy} onClick={leave} aria-label="Close" title="Close" className={`${btnGhost} -my-2 -mr-2.5 min-h-11 w-11 shrink-0 !bg-transparent !px-0 !text-my-ink-mid hover:!bg-my-sand`}><X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" /></button>
          </div>
        </div>
        {children}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {start ? <span className="mr-auto">{start}</span> : null}
          {close === null ? null : <button ref={cancel} type="button" disabled={busy} onClick={leave} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />{close}</button>}
          {submit}
        </div>
      </form>
    </dialog>
    {asking ? <LeaveQuestion onStay={() => setAsking(false)} onLeave={onClose} /> : null}
    </>
  );
}

export function Tabs<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; name: string; count?: number }[]; value: T; onChange: (id: T) => void }) {
  const row = useRef<HTMLDivElement>(null);
  // On phones, slide the row (never the page) so the chosen tab is in view.
  useLayoutEffect(() => {
    const list = row.current;
    const chosen = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!list || !chosen) return;
    const outer = list.getBoundingClientRect();
    const inner = chosen.getBoundingClientRect();
    if (inner.left < outer.left + 16) list.scrollLeft += inner.left - outer.left - 16;
    else if (inner.right > outer.right - 16) list.scrollLeft += inner.right - outer.right + 16;
  }, [value]);
  return (
    // Phones slide the row with a finger; bigger screens show every tab. The padding leaves room for the focus ring.
    <div ref={row} role="tablist" aria-label={label} className="-mx-4 -my-1.5 flex gap-1 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {items.map((item) => (
        <button key={item.id || "all"} type="button" role="tab" aria-selected={value === item.id} onClick={() => onChange(item.id)} className={`min-h-11 shrink-0 whitespace-nowrap rounded-full px-4 font-semibold ${value === item.id ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`}>
          {item.name}{item.count === undefined ? null : ` ${item.count}`}
        </button>
      ))}
    </div>
  );
}

// A button on the page's title row. When space runs out the other buttons drop their names first, then the main one.
export function HeaderButton({ label, Icon, onClick, primary = false, phone = true, disabled = false, busy = false }: { label: string; Icon: LucideIcon; onClick?: () => void; primary?: boolean; phone?: boolean; disabled?: boolean; busy?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={busy || disabled} aria-busy={busy} aria-label={label} title={label} className={`${primary ? btnPrimary : btnSecondary} shrink-0 whitespace-nowrap ${phone ? "" : "max-sm:hidden"} ${primary ? "@max-[439px]:w-12 @max-[439px]:px-0" : "@max-[599px]:w-12 @max-[599px]:px-0"}`}>
      <BusyIcon busy={busy} Icon={Icon} />
      <span className={primary ? "@max-[439px]:sr-only" : "@max-[599px]:sr-only"}>{label}</span>
    </button>
  );
}

// Phones: the frequent action sits bottom right, above the tab bar.
export function FloatingAdd({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="fixed bottom-[calc(88px+env(safe-area-inset-bottom))] right-4 z-30 inline-flex h-14 w-14 items-center justify-center rounded-full bg-my-brand text-my-on-brand shadow-my-popover sm:hidden">
      <Plus className="h-6 w-6" strokeWidth={2} aria-hidden="true" />
    </button>
  );
}

export type RowAction = { label: string; Icon: LucideIcon; run: () => void; danger?: boolean };

// The three-dot menu at the end of a row. The browser shows it above everything and closes it on Escape or a tap outside.
export function RowMenu({ name, actions, busy = false }: { name: string; actions: RowAction[]; busy?: boolean }) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const place = () => {
    const box = button.current?.getBoundingClientRect();
    if (!box || !menu.current) return;
    const height = actions.length * 52 + 14;
    const below = box.bottom + height <= globalThis.innerHeight;
    Object.assign(menu.current.style, { top: `${below ? box.bottom : Math.max(8, box.top - height)}px`, right: `${document.documentElement.clientWidth - box.right}px` });
  };
  // It is placed on the screen, not in the list, so it closes when the list moves under it.
  const watch = (event: React.ToggleEvent<HTMLDivElement>) => {
    if (event.newState !== "open") return;
    const close = () => menu.current?.hidePopover();
    globalThis.addEventListener("scroll", close, { capture: true, once: true });
    globalThis.addEventListener("resize", close, { once: true });
  };
  return (
    <span className="relative z-10 inline-flex shrink-0">
      <button ref={button} type="button" popoverTarget={id} disabled={busy} aria-busy={busy} aria-label={`More for ${name}`} title="More" className={`${btnGhost} min-h-11 w-11 !px-0`}><BusyIcon busy={busy} Icon={EllipsisVertical} className="h-5 w-5" /></button>
      <div ref={menu} id={id} popover="auto" onBeforeToggle={(event) => { if (event.newState === "open") place(); }} onToggle={watch} style={{ bottom: "auto", left: "auto" }} className="fixed m-0 w-48 flex-col gap-1 rounded-[14px] border border-my-line bg-my-card p-2 text-my-ink shadow-my-popover open:flex">
        {actions.map(({ label, Icon, run, danger }) => (
          <button key={label} type="button" onClick={() => { menu.current?.hidePopover(); run(); }} className={`${menuItem} ${danger ? "text-my-danger" : "text-my-ink"}`}><Icon className={icon} strokeWidth={1.75} aria-hidden="true" />{label}</button>
        ))}
      </div>
    </span>
  );
}

// Bringing something back from the archive is always one tap.
export function RestoreButton({ name, busy, onClick }: { name: string; busy: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={busy} aria-busy={busy} aria-label={`Restore ${name}`} title="Restore" className={`${btnGhost} min-h-11 shrink-0 whitespace-nowrap px-3 max-sm:w-11 max-sm:px-0`}><BusyIcon busy={busy} Icon={RotateCcw} /><span className="max-sm:hidden">Restore</span></button>
  );
}

export function Pager({ from, to, total, previous, next }: { from: number; to: number; total: number; previous?: () => void; next?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-sm tabular-nums text-my-ink-muted">{from} to {to} of {total}</span>
      <span className="flex gap-2">
        <button type="button" disabled={!previous} onClick={previous} aria-label="Previous" title="Previous" className={`${btnSecondary} px-4 max-sm:w-12 max-sm:px-0`}><ChevronLeft className={icon} strokeWidth={1.75} aria-hidden="true" /><span className="max-sm:hidden">Previous</span></button>
        <button type="button" disabled={!next} onClick={next} aria-label="Next" title="Next" className={`${btnSecondary} px-4 max-sm:w-12 max-sm:px-0`}><span className="max-sm:hidden">Next</span><ChevronRight className={icon} strokeWidth={1.75} aria-hidden="true" /></button>
      </span>
    </div>
  );
}

const back = "-ml-1 inline-flex min-h-11 items-center gap-1 self-start rounded-[10px] pr-2 font-semibold text-my-brand no-underline hover:bg-my-brand-tint";

// The way back to the list, at the top of a detail page. With an address it is a link; otherwise a button.
export function BackLink({ label, href, busy = false, onClick }: { label: string; href?: string; busy?: boolean; onClick?: (event: React.MouseEvent) => void }) {
  const inside = <><BusyIcon busy={busy} Icon={ChevronLeft} className="h-5 w-5" />{label}</>;
  return href ? <Link href={href} aria-busy={busy} onClick={onClick} className={back}>{inside}</Link> : <button type="button" onClick={onClick} className={back}>{inside}</button>;
}
