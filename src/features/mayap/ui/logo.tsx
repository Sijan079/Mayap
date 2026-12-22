// The Mayap mark: a marigold dot above a bowl. Vector, so it stays sharp as an app icon.
// The bowl follows --my-logo-bowl (blue on light, cream on dark) unless a hero passes its own colour.

type MarkProps = { size?: number; bowlClassName?: string; className?: string };

export function MayapMark({ size = 40, bowlClassName = "fill-my-logo-bowl stroke-my-logo-bowl", className }: MarkProps) {
  return (
    <svg viewBox="76 78 360 354" width={size} height={size} aria-hidden="true" className={className}>
      <path d="M96 258H416c0 88-64 154-160 154S96 346 96 258Z" className={bowlClassName} strokeWidth="20" strokeLinejoin="round" />
      <circle cx="256" cy="152" r="64" className="fill-my-marigold" />
    </svg>
  );
}

export function MayapLogo({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <MayapMark size={size} />
      <span className="font-my-display font-bold leading-none tracking-[-0.02em] text-my-brand" style={{ fontSize: Math.round(size * 0.8) }}>
        Mayap
      </span>
    </span>
  );
}
