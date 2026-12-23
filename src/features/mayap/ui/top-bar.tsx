import { MayapLogo } from "./logo";

// The bar on pages outside a workspace: Workspaces and Admin.
export default function TopBar({ admin = false, children }: { admin?: boolean; children?: React.ReactNode }) {
  return (
    <header className="border-b border-my-line bg-my-ground">
      <div className="mx-auto flex min-h-16 max-w-[1080px] items-center justify-between gap-3 px-4 sm:px-8">
        <span className="flex items-center gap-3">
          <MayapLogo size={32} />
          {admin ? <span className="border-l border-my-line pl-3 font-semibold text-my-ink-mid">Admin</span> : null}
        </span>
        {children}
      </div>
    </header>
  );
}
