import { X } from "lucide-react";
import { useEffect } from "react";
import { btnSecondary, chip } from "@/features/mayap/ui/styles";
import type { EventType } from "./sample-events";

export const icon = "h-[18px] w-[18px]";
export const page = "@container mx-auto flex max-w-[1080px] flex-col gap-5 px-4 py-6 sm:px-8 sm:py-8";
export const title = "m-0 min-w-0 truncate text-[28px] font-bold leading-[34px]";
export const tab = (on: boolean) => `min-h-11 shrink-0 rounded-full px-4 font-semibold ${on ? "bg-my-brand-tint text-my-brand" : "text-my-ink-mid hover:bg-my-sand"}`;

export const typeTone: Record<EventType, string> = {
  "Sunday School": "bg-my-brand-tint text-my-brand",
  "Prayer Time": "bg-my-sand text-my-ink-mid",
  Fellowship: "bg-my-warning-wash text-my-warning",
};

export const shortDate = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// Sample screens say so, so nobody thinks their attendance was kept.
export const SampleChip = () => <span className={`${chip} shrink-0 bg-my-warning-wash text-my-warning`}>Sample</span>;

export function Dialog({ heading, onClose, onSubmit, submit, children }: { heading: string; onClose: () => void; onSubmit: () => void; submit: React.ReactNode; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    globalThis.addEventListener("keydown", onKey);
    return () => globalThis.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-my-scrim sm:items-center sm:p-6">
      <div role="dialog" aria-modal="true" aria-label={heading} className="max-h-[92dvh] w-full max-w-[520px] overflow-y-auto rounded-t-[28px] bg-my-card p-6 shadow-my-sheet sm:rounded-[14px] sm:p-8 sm:shadow-my-popover">
        <form onSubmit={(event) => { event.preventDefault(); onSubmit(); }} className="flex flex-col gap-6">
          <h2 className="m-0 text-[22px] font-bold leading-7">{heading}</h2>
          {children}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className={btnSecondary}><X className={icon} strokeWidth={1.75} aria-hidden="true" />Cancel</button>
            {submit}
          </div>
        </form>
      </div>
    </div>
  );
}
