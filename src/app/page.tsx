import Link from "next/link";
import Showcase from "@/features/mayap/landing/showcase";
import HeroVideo from "@/features/mayap/ui/hero-video";
import { MayapMark } from "@/features/mayap/ui/logo";
import { btnGhost, btnPrimary, btnSecondary } from "@/features/mayap/ui/styles";

const REQUEST_HREF = "/workspaces?request=1";

export default function Home() {
  return (
    <main className="mayap min-h-dvh">
      <header className="border-b border-my-line">
        <div className="mx-auto flex min-h-20 max-w-[1120px] items-center justify-end gap-3 px-6">
          <Link href="/login" className={`${btnGhost} px-3 font-bold`}>Sign in</Link>
          <Link href={REQUEST_HREF} className={`${btnPrimary} font-bold`}>Request a workspace</Link>
        </div>
      </header>

      <section className="relative overflow-hidden bg-my-hero">
        <HeroVideo />
        <div aria-hidden="true" className="absolute inset-0 bg-black/20" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
        <div className="relative mx-auto flex min-h-[560px] max-w-[1120px] flex-col items-center justify-center gap-5 px-6 py-16 text-center [text-shadow:0_2px_28px_rgba(18,30,78,0.55)]">
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <MayapMark size={104} bowlClassName="fill-my-hero-ink stroke-my-hero-ink" className="h-auto w-[clamp(64px,12vw,104px)]" />
            <h1 className="m-0 text-[clamp(64px,16vw,112px)] font-bold leading-none tracking-[-0.03em] text-my-hero-ink">Mayap</h1>
          </div>
          <p className="m-0 max-w-[640px] text-[clamp(20px,5.4vw,26px)] font-semibold leading-[1.38] text-my-hero-ink">
            Your church groups, with their people in one place.
          </p>
        </div>
      </section>

      <Showcase />

      <section className="relative overflow-hidden bg-my-hero bg-cover bg-center text-my-hero-ink" style={{ backgroundImage: "url(/brand/psalm.jpg)" }}>
        <div aria-hidden="true" className="absolute inset-0 bg-my-hero opacity-60" />
        <div className="relative mx-auto flex max-w-[1120px] flex-col items-center gap-6 px-6 py-[clamp(56px,12vw,88px)] text-center">
          <MayapMark size={88} bowlClassName="fill-my-hero-ink stroke-my-hero-ink" />
          <p className="m-0 max-w-[760px] font-my-display text-[clamp(32px,8.5vw,48px)] font-bold leading-[1.17] tracking-[-0.02em]">Taste and see that the Lord is good.</p>
          <span className="text-lg leading-7 text-my-hero-ink-muted">Psalm 34:8 · “Mayap” is Kapampangan for good.</span>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1120px] flex-col items-center gap-6 px-6 py-[clamp(56px,12vw,88px)] text-center">
        <h2 className="m-0 max-w-[720px] text-[clamp(30px,8vw,44px)] font-bold leading-[1.18] tracking-[-0.02em]">Bring your ministry in.</h2>
        <p className="m-0 max-w-[560px] text-[19px] leading-[30px] text-my-ink-mid">Request a workspace for your church. We will set it up and send you the invitations.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href={REQUEST_HREF} className={`${btnPrimary} min-h-[52px] font-bold`}>Request a workspace</Link>
          <Link href="/login" className={`${btnSecondary} min-h-[52px] border-2 border-my-brand bg-transparent font-bold text-my-brand`}>Sign in</Link>
        </div>
      </section>

      <footer className="border-t border-my-line bg-my-card">
        <div className="mx-auto flex max-w-[1120px] justify-end px-6 py-7">
          <span className="text-[15px] leading-[22px] text-my-ink-mid">© 2026 Mayap. All rights reserved.</span>
        </div>
      </footer>
    </main>
  );
}
