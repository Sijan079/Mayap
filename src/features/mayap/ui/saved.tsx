"use client";

import { Check } from "lucide-react";
import { useSyncExternalStore } from "react";
import { savedMessage, watchSaved } from "./saved-store";
import { icon } from "./styles";

export { showSaved } from "./saved-store";

// Phones: at the top, clear of the tab bar and round + button. Bigger screens: at the bottom, clear of the page title. The empty box stays on the page so screen readers hear the change.
export function SavedMessage() {
  const text = useSyncExternalStore(watchSaved, savedMessage, () => "");
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-[calc(12px+env(safe-area-inset-top))] z-[60] flex justify-center sm:top-auto sm:bottom-6">
      {text ? (
        <span className="inline-flex min-h-12 items-center gap-2 rounded-[14px] border border-my-line bg-my-card px-5 py-3 font-semibold text-my-ink shadow-my-popover">
          <Check className={`${icon} shrink-0 text-my-brand`} strokeWidth={2.5} aria-hidden="true" />{text}
        </span>
      ) : null}
    </div>
  );
}
