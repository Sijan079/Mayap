import Link from "next/link";
import HeroVideo from "@/features/mayap/ui/hero-video";
import { MayapMark } from "@/features/mayap/ui/logo";
import { btnPrimary, btnSecondary } from "@/features/mayap/ui/styles";

const REQUEST_HREF = "/workspaces?request=1";

const reasons = [
  { n: "1", title: "Everything in one place", text: "Records were scattered across chats, notebooks and spreadsheets. Mayap gives each ministry one list, so nobody has to hunt for it." },
  { n: "2", title: "Always up to date", text: "Lists go stale when they are hard to change. In Mayap a name, number or team is a quick edit, so everyone sees the latest." },
  { n: "3", title: "Clear who cares", text: "Every ministry shows who leads it and who to ask, so a person who needs follow-up never falls through the cracks." },
];

export default function Home() {
  return (
    <main className="mayap min-h-screen">
      <header className="border-b border-my-line">
        <div className="mx-auto flex min-h-20 max-w-[1120px] items-center justify-end gap-3 px-6">
          <Link href="/login" className="inline-flex min-h-12 items-center px-3 text-[17px] font-bold text-my-brand no-underline">Sign in</Link>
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

      <section className="mx-auto flex max-w-[1120px] flex-col gap-10 px-6 pb-10 pt-[clamp(56px,12vw,88px)]">
        <h2 className="m-0 text-[clamp(30px,8vw,44px)] font-bold leading-[1.18] tracking-[-0.02em]">Why we built Mayap</h2>
        <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(280px,1fr))]">
          {reasons.map((reason) => (
            <div key={reason.n} className="flex flex-col gap-3.5 rounded-[20px] border border-my-line bg-my-card p-[clamp(24px,6vw,32px)]">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-my-marigold font-my-display text-2xl font-bold text-my-on-marigold">{reason.n}</span>
              <h3 className="m-0 text-[26px] font-bold leading-8">{reason.title}</h3>
              <p className="m-0 text-lg leading-7 text-my-ink-mid">{reason.text}</p>
            </div>
          ))}
        </div>
      </section>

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
