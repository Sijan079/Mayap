import TopBar from "./top-bar";
import { card, page, title as titleStyle } from "./styles";

const pulse = "bg-my-sand motion-safe:animate-pulse";

// Rows that stand in for a list while it loads.
export function RowsSkeleton({ label, rows = 3 }: { label: string; rows?: number }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className={`${card} divide-y divide-my-line overflow-hidden`}>
      {Array.from({ length: rows }, (_, n) => (
        <div key={n} className="flex min-h-16 items-center gap-3 px-4 py-3">
          <span className={`h-10 w-10 shrink-0 rounded-full ${pulse}`} />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span className={`h-4 w-44 max-w-full rounded-[6px] ${pulse}`} />
            <span className={`h-3.5 w-28 max-w-full rounded-[6px] ${pulse}`} />
          </span>
        </div>
      ))}
    </div>
  );
}

// Shown at once while a full page (Workspaces, Admin) loads its data.
export default function PageSkeleton({ title, admin }: { title: string; admin?: boolean }) {
  return (
    <div className="mayap min-h-dvh">
      <TopBar admin={admin}><span className={`h-11 w-11 rounded-full ${pulse}`} /></TopBar>
      <main className={page}>
        <h1 className={titleStyle}>{title}</h1>
        <RowsSkeleton label={`Loading ${title}`} />
      </main>
    </div>
  );
}

// Shown inside the workspace frame while the next page loads.
export function ScreenSkeleton() {
  return (
    <main className={page}>
      <span className={`h-[34px] w-40 rounded-[10px] ${pulse}`} />
      <span className={`h-12 w-full rounded-[10px] ${pulse}`} />
      <RowsSkeleton label="Loading" rows={6} />
    </main>
  );
}
