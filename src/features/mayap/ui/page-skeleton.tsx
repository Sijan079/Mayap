import { MayapLogo } from "@/features/mayap/ui/logo";
import { card } from "@/features/mayap/ui/styles";

// Shown at once while a full page (Workspaces, Admin) loads its data.
export default function PageSkeleton({ title, maxWidth, admin }: { title: string; maxWidth: string; admin?: boolean }) {
  return (
    <div className="mayap min-h-dvh" role="status" aria-busy="true" aria-label={`Loading ${title}`}>
      <header className="border-b border-my-line bg-my-ground">
        <div className={`mx-auto flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6 ${maxWidth}`}>
          <span className="flex items-center gap-3">
            <MayapLogo size={32} />
            {admin ? <span className="border-l border-my-line pl-3 text-[15px] font-medium text-my-ink-mid">Admin</span> : null}
          </span>
          <span className="h-11 w-11 rounded-full bg-my-sand motion-safe:animate-pulse" />
        </div>
      </header>
      <main className={`mx-auto flex flex-col gap-6 px-4 py-8 sm:px-6 ${maxWidth}`}>
        <h1 className="m-0 text-2xl font-semibold leading-[32px] sm:text-[30px] sm:leading-[38px]">{title}</h1>
        <div className={`${card} overflow-hidden`}>
          {[0, 1, 2].map((n) => (
            <div key={n} className="flex items-center justify-between gap-3 border-t border-my-line px-4 py-4 first:border-t-0 md:px-6">
              <span className="flex min-w-0 flex-1 flex-col gap-2">
                <span className="h-4 w-44 rounded bg-my-sand motion-safe:animate-pulse" />
                <span className="h-3.5 w-56 max-w-full rounded bg-my-sand motion-safe:animate-pulse" />
              </span>
              <span className="h-11 w-24 rounded-[10px] bg-my-sand motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
