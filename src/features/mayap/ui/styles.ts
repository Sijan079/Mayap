// Shared class strings for the Mayap trial screens, from the design system's Button, Field and Chip.

export const btnBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[10px] px-5 text-base font-semibold no-underline transition-colors disabled:cursor-not-allowed disabled:bg-my-sand disabled:text-my-disabled disabled:border-transparent";

export const btnPrimary = `${btnBase} bg-my-brand text-my-on-brand hover:bg-my-brand-hover`;
export const btnSecondary = `${btnBase} border border-my-field-border bg-my-card text-my-ink hover:bg-my-sand`;
export const btnTonal = `${btnBase} bg-my-brand-tint text-my-brand hover:bg-my-sand`;
export const btnGhost = `${btnBase} text-my-brand hover:bg-my-brand-tint`;

export const field =
  "min-h-12 w-full rounded-[10px] border border-my-field-border bg-my-card px-3.5 text-base text-my-ink placeholder:text-my-ink-muted";

export const card = "rounded-[14px] border border-my-line bg-my-card";

export const chip = "inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-xs font-semibold";
export const chipRole = {
  OWNER: `${chip} bg-my-brand-tint text-my-brand`,
  ADMIN: `${chip} bg-my-chip-wash text-my-chip-text`,
  MEMBER: `${chip} bg-my-sand text-my-ink-mid`,
} as const;

export const avatar =
  "inline-flex shrink-0 items-center justify-center rounded-full bg-my-brand-tint font-semibold text-my-brand";

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}
